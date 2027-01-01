#include <Arduino.h>
#include <ArduinoJson.h>
#include <ArduinoOTA.h>
#include <BH1750.h>
#include <HTTPClient.h>
#include <PubSubClient.h>
#include <WiFi.h>
#include <Wire.h>
#include <Adafruit_SHTC3.h>
#include <math.h>
#include <string.h>

#include "pins.h"

#if __has_include("secrets.h")
#include "secrets.h"
#else
#error "Puuttuva konfiguraatio: kopioi include/secrets.example.h -> include/secrets.h ja täytä Wi-Fi- ja Verso-asetukset."
#endif

constexpr char FIRMWARE_VERSION[] = "esp32c6-tent-0.2.0";
constexpr unsigned long WIFI_CONNECT_TIMEOUT_MS = 20000;
constexpr unsigned long MQTT_RECONNECT_INTERVAL_MS = 10000;
constexpr int ADC_SAMPLE_COUNT = 15;

Adafruit_SHTC3 shtc3;
BH1750 lightMeter(BH1750_I2C_ADDR);
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

bool hasShtc3 = false;
bool hasBh1750 = false;
bool otaInitialized = false;
unsigned long lastSendMs = 0;
unsigned long lastMqttAttemptMs = 0;

static float round1(float value) {
  return roundf(value * 10.0f) / 10.0f;
}

static uint32_t readMedianMilliVolts(int pin) {
  uint32_t samples[ADC_SAMPLE_COUNT];
  for (int i = 0; i < ADC_SAMPLE_COUNT; ++i) {
    samples[i] = analogReadMilliVolts(pin);
    delay(5);
  }

  // Insertion sort pienelle näytemäärälle
  for (int i = 1; i < ADC_SAMPLE_COUNT; ++i) {
    uint32_t key = samples[i];
    int j = i - 1;
    while (j >= 0 && samples[j] > key) {
      samples[j + 1] = samples[j];
      --j;
    }
    samples[j + 1] = key;
  }

  // Keskiarvo keskimmäisestä 5 näytteestä kohinan poistamiseksi
  constexpr int mid = ADC_SAMPLE_COUNT / 2;
  uint32_t sum = 0;
  for (int i = mid - 2; i <= mid + 2; ++i) {
    sum += samples[i];
  }
  return sum / 5;
}

static float milliVoltsToMoisturePct(uint32_t mv, int dryMv, int wetMv) {
  if (dryMv == wetMv) return 0.0f;
  float pct = 100.0f * (static_cast<float>(dryMv) - static_cast<float>(mv)) /
              (static_cast<float>(dryMv) - static_cast<float>(wetMv));
  if (pct < 0.0f) pct = 0.0f;
  if (pct > 100.0f) pct = 100.0f;
  return round1(pct);
}

static void initOta() {
  if (!ENABLE_OTA || otaInitialized) return;

  ArduinoOTA.setHostname(DEVICE_HOSTNAME);
  if (strlen(OTA_PASSWORD) > 0) {
    ArduinoOTA.setPassword(OTA_PASSWORD);
  }

  ArduinoOTA.onStart([]() {
    Serial.println("[OTA] Päivitys alkaa...");
  });
  ArduinoOTA.onEnd([]() {
    Serial.println("\n[OTA] Päivitys valmis, käynnistetään uudelleen.");
  });
  ArduinoOTA.onProgress([](unsigned int progress, unsigned int total) {
    static unsigned int lastPct = 255;
    unsigned int pct = total > 0 ? (progress * 100U) / total : 0;
    if (pct != lastPct && (pct % 10 == 0 || pct == 100)) {
      lastPct = pct;
      Serial.printf("[OTA] %u%%\n", pct);
    }
  });
  ArduinoOTA.onError([](ota_error_t error) {
    Serial.printf("[OTA] Virhe (%u)\n", static_cast<unsigned int>(error));
  });

  ArduinoOTA.begin();
  otaInitialized = true;
  Serial.printf("[OTA] Valmis osoitteessa %s.local\n", DEVICE_HOSTNAME);
}

static bool ensureWifiConnected() {
  if (WiFi.status() == WL_CONNECTED) {
    initOta();
    return true;
  }

  Serial.printf("[WiFi] Yhdistetään verkkoon \"%s\"", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.setHostname(DEVICE_HOSTNAME);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && (millis() - start) < WIFI_CONNECT_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("[WiFi] Yhdistetty! IP: %s, RSSI: %d dBm\n",
                  WiFi.localIP().toString().c_str(), WiFi.RSSI());
    initOta();
    return true;
  }

  Serial.println("[WiFi] Yhteys aikakatkaistiin, yritetään uudelleen seuraavalla kierroksella.");
  return false;
}

static void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String body;
  body.reserve(length);
  for (unsigned int i = 0; i < length; ++i) {
    body += static_cast<char>(payload[i]);
  }
  Serial.printf("[MQTT] Komento aiheesta %s: %s\n", topic, body.c_str());

  JsonDocument cmdDoc;
  if (deserializeJson(cmdDoc, body) == DeserializationError::Ok) {
    const char* commandType = cmdDoc["commandType"] | "";
    if (strcmp(commandType, "reboot") == 0) {
      Serial.println("[MQTT] Käynnistetään uudelleen komennosta...");
      delay(200);
      ESP.restart();
    }
  }
}

static bool ensureMqttConnected() {
  if (!ENABLE_MQTT_TELEMETRY) return false;
  if (mqttClient.connected()) return true;

  unsigned long now = millis();
  if (lastMqttAttemptMs != 0 && (now - lastMqttAttemptMs) < MQTT_RECONNECT_INTERVAL_MS) {
    return false;
  }
  lastMqttAttemptMs = now;

  String clientId = String(DEVICE_HOSTNAME) + "-" + String(static_cast<uint32_t>(ESP.getEfuseMac()), HEX);
  Serial.printf("[MQTT] Yhdistetään brokeriin %s:%u (client: %s)...\n",
                MQTT_HOST, MQTT_PORT, clientId.c_str());

  bool connected = false;
  if (strlen(MQTT_USER) > 0) {
    connected = mqttClient.connect(clientId.c_str(), MQTT_USER, MQTT_PASS);
  } else {
    connected = mqttClient.connect(clientId.c_str());
  }

  if (connected) {
    String cmdTopic = String("verso/") + VERSO_DEVICE_KEY + "/cmd";
    mqttClient.subscribe(cmdTopic.c_str());
    Serial.printf("[MQTT] Yhdistetty! Tilattu komentoaihe: %s\n", cmdTopic.c_str());
    return true;
  }

  Serial.printf("[MQTT] Yhdistäminen epäonnistui (rc=%d)\n", mqttClient.state());
  return false;
}

static void initSensors() {
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);

  hasShtc3 = shtc3.begin(&Wire);
  if (hasShtc3) {
    Serial.println("[I2C] SHTC3 löytyi (lämpötila + ilmankosteus)");
  } else {
    Serial.println("[I2C] VAROITUS: SHTC3 ei vastannut — tarkista johdotus (SDA/SCL/3V3/GND)");
  }

  hasBh1750 = lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, BH1750_I2C_ADDR, &Wire);
  if (hasBh1750) {
    Serial.printf("[I2C] BH1750 löytyi osoitteesta 0x%02X (valaistus)\n", BH1750_I2C_ADDR);
  } else {
    Serial.printf("[I2C] VAROITUS: BH1750 ei vastannut osoitteessa 0x%02X\n", BH1750_I2C_ADDR);
  }

  analogReadResolution(12);
  if (ENABLE_SOIL_1) {
    analogSetPinAttenuation(PIN_SOIL_1, ADC_11db);
  }
  if (ENABLE_SOIL_2) {
    analogSetPinAttenuation(PIN_SOIL_2, ADC_11db);
  }
}

static void sendViaHttp(const String& payload) {
  HTTPClient http;
  http.setTimeout(10000);
  if (!http.begin(VERSO_TELEMETRY_URL)) {
    Serial.println("[HTTP] URL:n alustus epäonnistui.");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + VERSO_DEVICE_TOKEN);

  int statusCode = http.POST(payload);
  if (statusCode > 0) {
    String response = http.getString();
    Serial.printf("[HTTP] POST %d -> %s\n", statusCode, response.c_str());
  } else {
    Serial.printf("[HTTP] Lähetys epäonnistui: %s\n", http.errorToString(statusCode).c_str());
  }
  http.end();
}

static void sendViaMqtt(const String& payload) {
  if (!ensureMqttConnected()) {
    return;
  }

  String topic = String("verso/") + VERSO_DEVICE_KEY + "/telemetry";
  if (mqttClient.publish(topic.c_str(), payload.c_str())) {
    Serial.printf("[MQTT] Julkaistu aiheeseen %s (%u tavua)\n",
                  topic.c_str(), static_cast<unsigned int>(payload.length()));
  } else {
    Serial.println("[MQTT] Julkaisu epäonnistui.");
  }
}

static void collectAndSendTelemetry() {
  if (!ensureWifiConnected()) {
    return;
  }

  JsonDocument doc;
  doc["rssi_dbm"] = WiFi.RSSI();
  doc["firmware_version"] = FIRMWARE_VERSION;

  JsonObject readings = doc["readings"].to<JsonObject>();
  int readingCount = 0;

  if (hasShtc3) {
    sensors_event_t humidity, temp;
    if (shtc3.getEvent(&humidity, &temp)) {
      float tempC = round1(temp.temperature);
      float humPct = round1(humidity.relative_humidity);
      readings["temperature"] = tempC;
      readings["humidity"] = humPct;
      readingCount += 2;
      Serial.printf("[SHTC3] Lämpötila: %.1f °C, Kosteus: %.1f %%\n", tempC, humPct);
    } else {
      Serial.println("[SHTC3] Lukeminen epäonnistui");
    }
  }

  if (hasBh1750) {
    float lux = lightMeter.readLightLevel();
    if (lux >= 0.0f && isfinite(lux)) {
      float roundedLux = round1(lux);
      readings["lux"] = roundedLux;
      readingCount += 1;
      Serial.printf("[BH1750] Valaistus: %.1f lx\n", roundedLux);
    } else {
      Serial.println("[BH1750] Lukeminen epäonnistui");
    }
  }

  if (ENABLE_SOIL_1) {
    uint32_t mv1 = readMedianMilliVolts(PIN_SOIL_1);
    float soil1 = milliVoltsToMoisturePct(mv1, SOIL_1_DRY_MV, SOIL_1_WET_MV);
    readings["soil_moisture_1"] = soil1;
    readingCount += 1;
    Serial.printf("[Soil 1] %lu mV -> %.1f %%\n", static_cast<unsigned long>(mv1), soil1);
  }

  if (ENABLE_SOIL_2) {
    uint32_t mv2 = readMedianMilliVolts(PIN_SOIL_2);
    float soil2 = milliVoltsToMoisturePct(mv2, SOIL_2_DRY_MV, SOIL_2_WET_MV);
    readings["soil_moisture_2"] = soil2;
    readingCount += 1;
    Serial.printf("[Soil 2] %lu mV -> %.1f %%\n", static_cast<unsigned long>(mv2), soil2);
  }

  if (readingCount == 0) {
    Serial.println("[Telemetria] Ei mittausarvoja lähetettäväksi.");
    return;
  }

  String payload;
  serializeJson(doc, payload);

  if (ENABLE_HTTP_TELEMETRY) {
    sendViaHttp(payload);
  }
  if (ENABLE_MQTT_TELEMETRY) {
    sendViaMqtt(payload);
  }
}

void setup() {
  Serial.begin(115200);
  delay(1500);  // Hetki aikaa natiiville USB CDC -sarjaportille avautua

  Serial.println("\n=== Verso Kasvatusteltan anturisolmu ===");
  Serial.printf("Firmware: %s\n", FIRMWARE_VERSION);

  initSensors();

  if (ENABLE_MQTT_TELEMETRY) {
    mqttClient.setServer(MQTT_HOST, MQTT_PORT);
    mqttClient.setBufferSize(1024);
    mqttClient.setCallback(onMqttMessage);
  }

  ensureWifiConnected();
}

void loop() {
  if (ENABLE_OTA && otaInitialized) {
    ArduinoOTA.handle();
  }

  if (ENABLE_MQTT_TELEMETRY && WiFi.status() == WL_CONNECTED) {
    if (mqttClient.connected()) {
      mqttClient.loop();
    } else {
      ensureMqttConnected();
    }
  }

  unsigned long now = millis();
  if (lastSendMs == 0 || (now - lastSendMs) >= SEND_INTERVAL_MS) {
    lastSendMs = now;
    collectAndSendTelemetry();
  }

  delay(20);
}
