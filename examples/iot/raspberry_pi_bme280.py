#!/usr/bin/env python3
"""
Verso — Raspberry Pi esimerkki (HTTP REST tai MQTT)
Asenna riippuvuudet: pip install requests (ja valinnaisesti adafruit-circuitpython-bme280)
Ajo esim. cronissa joka minuutti:
  * * * * * /usr/bin/python3 /home/pi/verso_bme280.py
"""

import os
import json
import urllib.request

VERSO_URL = os.environ.get("VERSO_URL", "http://192.168.1.100:3000/api/v1/telemetry")
DEVICE_TOKEN = os.environ.get("VERSO_TOKEN", "vrs_vaihda_tama_oikeaan_avaimeen")


def read_sensors():
    # Korvaa oikealla BME280/SHT31-luvulla tarvittaessa
    return {
        "temperature": 24.8,
        "humidity": 60.2,
        "light_state": 1,
    }


def main():
    payload = {
        "firmware_version": "raspi-py-1.0",
        "readings": read_sensors(),
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        VERSO_URL,
        data=data,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {DEVICE_TOKEN}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        print("Status:", resp.status, resp.read().decode("utf-8"))


if __name__ == "__main__":
    main()
