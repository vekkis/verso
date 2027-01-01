#pragma once

// Kopioi tämä tiedosto nimellä include/secrets.h (gitignored) ja täytä omat arvot.

// 2.4 GHz Wi-Fi (ESP32-C6 ei tue 5 GHz -verkkoa)
constexpr char WIFI_SSID[] = "KOTIVERKKO";
constexpr char WIFI_PASS[] = "SALASANA";

// Laitteen verkkonimi (mDNS & OTA: <DEVICE_HOSTNAME>.local)
constexpr char DEVICE_HOSTNAME[] = "verso-tent-esp32c6";

// Lähetystapa: valitse HTTP, MQTT tai molemmat (yksi riittää normaalikäytössä)
constexpr bool ENABLE_HTTP_TELEMETRY = true;
constexpr bool ENABLE_MQTT_TELEMETRY = false;

// --- HTTP REST API ---
// Verso-palvelimen telemetriaosoite kotiverkossa (tai julkinen HTTPS-osoite)
constexpr char VERSO_TELEMETRY_URL[] = "http://192.168.1.100:3000/api/v1/telemetry";
// Luo laite Verson sivulla /asetukset/laitteet ja kopioi vrs_...-avain tähän
constexpr char VERSO_DEVICE_TOKEN[] = "vrs_vaihda_tama_oikeaan_avaimeen";

// --- MQTT (kun Verso ajetaan: docker compose --profile mqtt up -d) ---
constexpr char MQTT_HOST[] = "192.168.1.100";
constexpr uint16_t MQTT_PORT = 1883;
constexpr char MQTT_USER[] = "";  // Jätä tyhjäksi jos allow_anonymous true
constexpr char MQTT_PASS[] = "";
// Laitteen deviceKey Verson /asetukset/laitteet -sivulta (aihe: verso/<key>/telemetry)
constexpr char VERSO_DEVICE_KEY[] = "teltta-esp32";

// --- Langaton OTA-päivitys (ArduinoOTA) ---
constexpr bool ENABLE_OTA = true;
// Suositeltavaa asettaa salasana kotiverkossakin (tyhjä = ei salasanaa)
constexpr char OTA_PASSWORD[] = "vaihda-ota-salasana";

// Lähetysväli millisekunteina (60 000 ms = 1 minuutti)
constexpr unsigned long SEND_INTERVAL_MS = 60000;

// Kapasitiivisten maankosteusantureiden kalibrointi millivoltteina (3.3V syötöllä).
// Kapasitiivisessa anturissa KUIVA antaa korkeamman jännitteen ja MÄRKÄ matalamman.
// Katso tarkat mV-lukemat sarjamonitorista (115200 baud) ilmassa (kuiva) ja vesilasissa (märkä).
constexpr int SOIL_1_DRY_MV = 2400;
constexpr int SOIL_1_WET_MV = 1050;

constexpr int SOIL_2_DRY_MV = 2400;
constexpr int SOIL_2_WET_MV = 1050;
