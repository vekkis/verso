"""
Verso — ESP32 MicroPython esimerkki (HTTP REST API)
Lähettää lämpötilan, ilmankosteuden ja maankosteuden kotipalvelimen Versoon.
Vaihda Wi-Fi-tiedot, palvelimen IP sekä laiteavain (/asetukset/laitteet).
"""

import time
import network
import urequests
from machine import ADC, Pin
import dht

WIFI_SSID = "KOTIVERKKO"
WIFI_PASSWORD = "SALASANA"

VERSO_URL = "http://192.168.1.100:3000/api/v1/telemetry"
DEVICE_TOKEN = "vrs_vaihda_tama_oikeaan_avaimeen"

SENSOR_DHT = dht.DHT22(Pin(15))
SOIL_ADC = ADC(Pin(34))
SOIL_ADC.atten(ADC.ATTN_11DB)
LIGHT_PIN = Pin(2, Pin.IN)

INTERVAL_SEC = 60


def connect_wifi():
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    if not wlan.isconnected():
        print("Yhdistetään Wi-Fi-verkkoon...")
        wlan.connect(WIFI_SSID, WIFI_PASSWORD)
        while not wlan.isconnected():
            time.sleep(0.5)
    print("Yhdistetty:", wlan.ifconfig())
    return wlan


def read_soil_moisture_pct():
    # Kalibroi arvot oman anturin kuivan ja märän lukeman mukaan
    raw_dry = 3100
    raw_wet = 1350
    raw = SOIL_ADC.read()
    pct = (raw_dry - raw) * 100.0 / (raw_dry - raw_wet)
    return round(max(0.0, min(100.0, pct)), 1)


def send_telemetry(wlan):
    SENSOR_DHT.measure()
    payload = {
        "rssi_dbm": wlan.status("rssi"),
        "firmware_version": "micropython-1.0",
        "readings": {
            "temperature": round(SENSOR_DHT.temperature(), 1),
            "humidity": round(SENSOR_DHT.humidity(), 1),
            "soil_moisture_1": read_soil_moisture_pct(),
            "light_state": LIGHT_PIN.value(),
        },
    }
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {DEVICE_TOKEN}",
    }
    res = urequests.post(VERSO_URL, json=payload, headers=headers)
    try:
        print("Verso vastasi:", res.status_code, res.text)
    finally:
        res.close()


def main():
    wlan = connect_wifi()
    while True:
        try:
            send_telemetry(wlan)
        except Exception as exc:
            print("Virhe lähetyksessä:", exc)
        time.sleep(INTERVAL_SEC)


if __name__ == "__main__":
    main()
