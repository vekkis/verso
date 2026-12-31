/*
 * Verso — ESP32 Arduino esimerkki (HTTP REST API)
 * Lähettää anturidatan JSON-muodossa kotiverkon Verso-palvelimelle.
 * Vaihda Wi-Fi-tunnukset, palvelimen IP-osoite sekä laiteavain.
 */

#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "KOTIVERKKO";
const char* WIFI_PASS = "SALASANA";
const char* VERSO_URL = "http://192.168.1.100:3000/api/v1/telemetry";
const char* DEVICE_TOKEN = "vrs_vaihda_tama_oikeaan_avaimeen";

const unsigned long SEND_INTERVAL_MS = 60000;
unsigned long lastSend = 0;

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Yhdistetään Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nYhdistetty!");
}

void sendTelemetry(float tempC, float humidityPct, float soilPct, int lightOn) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(VERSO_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + DEVICE_TOKEN);

  String payload = "{";
  payload += "\"rssi_dbm\":" + String(WiFi.RSSI()) + ",";
  payload += "\"firmware_version\":\"arduino-1.0\",";
  payload += "\"readings\":{";
  payload += "\"temperature\":" + String(tempC, 1) + ",";
  payload += "\"humidity\":" + String(humidityPct, 1) + ",";
  payload += "\"soil_moisture_1\":" + String(soilPct, 1) + ",";
  payload += "\"light_state\":" + String(lightOn);
  payload += "}}";

  int code = http.POST(payload);
  Serial.printf("HTTP %d: %s\n", code, http.getString().c_str());
  http.end();
}

void loop() {
  unsigned long now = millis();
  if (lastSend == 0 || now - lastSend >= SEND_INTERVAL_MS) {
    lastSend = now;
    // Korvaa oikeilla anturilukemilla (esim. BME280 / DHT22 / kapasitiivinen anturi)
    float tempC = 25.2;
    float humidityPct = 61.5;
    float soilPct = 52.0;
    int lightOn = 1;
    sendTelemetry(tempC, humidityPct, soilPct, lightOn);
  }
  delay(1000);
}
