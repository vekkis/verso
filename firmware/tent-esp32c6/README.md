# Verso — Kasvatusteltan ESP32-C6-firmware

PlatformIO (`pioarduino` / Arduino Core 3.x) -firmware **Waveshare ESP32-C6-Pico (WS-26845)** -levylle. Lukee seuraavat anturit ja lähettää mittaukset Versoon joko **HTTP REST API:lla** (`POST /api/v1/telemetry`) tai **MQTT:llä** (`verso/<device_key>/telemetry`), ja tukee **langattomia OTA-päivityksiä** kotiverkossa:

- **Soldered SHTC3** (I2C) → `temperature` (°C) & `humidity` (%) — Verso laskee näistä automaattisesti myös `vpd`:n (kPa)
- **Adafruit BH1750** (I2C) → `lux` (lx)
- **2 × Analogi-kapasitiivinen maankosteusanturi (CAP-SHYG)** → `soil_moisture_1` (%) & `soil_moisture_2` (%)

---

## Kytkentä (Waveshare ESP32-C6-Pico)

| Komponentti | Anturin pinni | ESP32-C6-Pico | Huomio |
| --- | --- | --- | --- |
| **SHTC3** ↔ **BH1750** | STEMMA QT / Qwiic | Ketjuta JST-SH-kaapelilla | Molemmat samaan I2C-väylään (`0x70` & `0x23`) |
| **I2C-väylä** (ensimmäinen anturi) | `VCC` / `3V3` | `3V3` | 3.3 V |
| | `GND` | `GND` | Maa |
| | `SDA` | `GPIO22` | Levyn I2C-väylä (sisäiset pull-upit valmiina) |
| | `SCL` | `GPIO23` | Levyn I2C-väylä |
| **Maankosteus 1** | `VCC` | `3V3` | **Älä käytä 5V!** ESP32-C6 ADC on max 3.3 V |
| | `GND` | `GND` | Maa |
| | `AOUT` / `SIG` | `GPIO0` (`ADC1_CH0`) | |
| **Maankosteus 2** | `VCC` | `3V3` | **Älä käytä 5V!** |
| | `GND` | `GND` | Maa |
| | `AOUT` / `SIG` | `GPIO1` (`ADC1_CH1`) | |

> Jos kytket aluksi vain toisen maankosteusanturin (tai et kumpaakaan), aseta `ENABLE_SOIL_1` / `ENABLE_SOIL_2` arvoon `false` tiedostossa `include/pins.h`, jotta kelluva ADC-pinni ei lähetä satunnaislukemia.

---

## Käyttöönotto

1. **Luo laite Versossa:**
   - Avaa `/asetukset/laitteet`, luo uusi laite (esim. *Kasvatusteltta*) ja kopioi kerran näytettävä `vrs_...`-avain (HTTP) tai laitteen `deviceKey` (MQTT).

2. **Luo oma salaisuustiedosto** (ei päädy gittiin):
   ```bash
   cp include/secrets.example.h include/secrets.h
   ```
   Täytä `include/secrets.h`-tiedostoon 2.4 GHz Wi-Fi-tunnukset, lähetystapa (`ENABLE_HTTP_TELEMETRY` / `ENABLE_MQTT_TELEMETRY`), Verson osoite/avain sekä `OTA_PASSWORD`.

3. **Ensimmäinen flashaus USB-C:llä:**
   - **VS Code:** Asenna **pioarduino IDE** -laajennus (tai PlatformIO IDE) ja avaa kansio `firmware/tent-esp32c6`.
   - **Komentorivi:**
     ```bash
     cd firmware/tent-esp32c6
     pio run -t upload
     pio device monitor
     ```

4. **Kalibroi maankosteusanturit:**
   - Avaa sarjamonitori (`115200` baud).
   - Katso `mV`-arvo anturin ollessa kuivana ilmassa → merkitse `SOIL_1_DRY_MV` / `SOIL_2_DRY_MV`.
   - Upota anturin mittaosa (älä elektroniikkaosaa!) vesilasiin ja katso `mV`-arvo → merkitse `SOIL_1_WET_MV` / `SOIL_2_WET_MV`.
   - Päivitä firmis (nyt jo langattomasti OTA:lla!).

---

## MQTT-käyttö

Kun käynnistät Verson MQTT-profiililla:
```bash
docker compose --profile mqtt up -d --build
```
Aseta `include/secrets.h`-tiedostossa:
- `ENABLE_MQTT_TELEMETRY = true` (ja halutessasi `ENABLE_HTTP_TELEMETRY = false`)
- `MQTT_HOST` = palvelimen LAN-IP, `VERSO_DEVICE_KEY` = laitteen `deviceKey` Versosta

ESP32 julkaisee mittaukset aiheeseen `verso/<deviceKey>/telemetry` ja kuuntelee komentoja aiheesta `verso/<deviceKey>/cmd` (tukee jo esim. `{"commandType":"reboot"}`).

---

## Langaton OTA-päivitys (Wi-Fi)

Ensimmäisen USB-flashauksen jälkeen ESP32-C6 on päivitettävissä suoraan Wi-Fin yli ilman USB-kaapelia:

```bash
cd firmware/tent-esp32c6
pio run -e waveshare_esp32c6_pico_ota -t upload --upload-flags="--auth=OTA_SALASANA"
```

Jos mDNS (`verso-tent-esp32c6.local`) ei toimi verkossasi, korvaa osoite ESP:n IP:llä:
```bash
pio run -e waveshare_esp32c6_pico_ota -t upload --upload-port 192.168.1.XXX --upload-flags="--auth=OTA_SALASANA"
```

> **Vinkki USB-lataustilaan:** Jos ensimmäinen USB-upload ei ala automaattisesti, pidä levyn **BOOT**-nappia pohjassa, paina lyhyesti **RESET** ja vapauta **BOOT**.
