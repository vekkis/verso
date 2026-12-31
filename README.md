# Verso — Kotipuutarhan ja kasvatusteltan ylläpitosivusto

**Verso** on itse hostattava, mobiili edellä suunniteltu (PWA) web-sovellus kotipuutarhan (chilit, kurkut, tomaatit, paprikat, yrtit jne.) ja sisäkasvatusteltan seurantaan.

- **Kasvikohtaiset sivut**: kasvuvaiheen aikapalkki, päivälaskurit, Scoville-mittari, päiväkirjamerkinnät, kuvagalleria, ennen/jälkeen-kuvavertailu ja tulostettavat QR-ruukkutarrat.
- **Maksuton lajiketietojen haku**: mukana ~50 kuratoitua kotipuutarhalajiketta suomeksi + automaattinen haku avoimista tietolähteistä (Wikipedia FI/EN, Wikidata, GBIF) ilman API-avaimia.
- **Monen käyttäjän kirjautuminen + julkinen lukunäkymä**: ulkopuolisille näkyvät vain julkiseksi merkityt kasvit/käppyrät. Vapaa rekisteröityminen on pois päältä — pääkäyttäjä lisää muut käyttäjät hallinnasta tai kertakäyttöisellä kutsulinkillä.
- **ESP32 / Raspberry Pi -telemetria**: HTTP REST API (`POST /api/v1/telemetry`) + valinnainen MQTT-tuki (`mosquitto` + `verso-iot-worker`), automaattinen anturien tunnistus, Tetens-VPD-laskenta, tavoitevyöhykkeillä varustetut käppyrät ja webhook-hälytykset (ntfy.sh / Discord).

---

## Pika-asennus omalle palvelimelle (Docker Compose)

1. Kopioi ympäristömuuttujat ja vaihda salasanat:
   ```bash
   cp .env.example .env
   ```
   Aseta vähintään `POSTGRES_PASSWORD`, päivitä `DATABASE_URL` samalla salasanalla ja aseta `NEXT_PUBLIC_SITE_URL` (esim. `https://verso.omadomain.fi`).

2. Käynnistä sovellus ja tietokanta:
   ```bash
   docker compose up -d --build
   ```
   Ensimmäisellä käynnistyksellä kontti ajaa automaattisesti SQL-migraatiot (`drizzle/0000_initial.sql`) ja lisää aloitustiedot (lajikekirjasto + oletusalueet).

3. Avaa selaimessa `http://<palvelimen-ip>:3000/asennus` ja luo ensimmäinen pääkäyttäjätili (`admin`). Sen jälkeen `/asennus` sulkeutuu pysyvästi.

---

## Valinnaiset Docker Compose -profiilit

- **MQTT-broker + kuuntelija lähiverkon antureille**:
  ```bash
  docker compose --profile mqtt up -d --build
  ```
- **Sisäänrakennettu Cloudflare Tunnel**:
  Lisää `.env`-tiedostoon `CLOUDFLARE_TUNNEL_TOKEN=...` ja `COOKIE_SECURE=true`, sitten:
  ```bash
  docker compose --profile tunnel up -d
  ```
- **Kaikki yhdessä**:
  ```bash
  docker compose --profile mqtt --profile tunnel up -d --build
  ```

---

## Cloudflare Tunnel + LAN-anturit

Jos sinulla on jo `cloudflared` ajossa palvelimella:
1. Ohjaa julkinen hostname (esim. `verso.omadomain.fi`) osoitteeseen `http://localhost:3000` (tai `http://verso-web:3000` samassa Docker-verkossa).
2. Aseta `.env`:iin:
   ```env
   COOKIE_SECURE=true
   NEXT_PUBLIC_SITE_URL=https://verso.omadomain.fi
   ```
3. Lähiverkon ESP32 / Raspberry Pi -laitteet voivat lähettää mittauksia suoraan kotiverkossa osoitteeseen:
   `http://<kotipalvelimen-ip>:3000/api/v1/telemetry`
   ilman internet-kiertotietä!

---

## ESP32 / Raspberry Pi -antureiden liittäminen

1. Siirry kirjautuneena ylläpitäjänä sivulle **`/asetukset/laitteet`**.
2. Luo uusi laite (esim. *Teltta ESP32*) ja kopioi kerran näytettävä `vrs_...` API-avain.
3. Käytä valmista esimerkkiä kansiosta `examples/iot/`:
   - `examples/iot/esp32_micropython.py`
   - `examples/iot/esp32_arduino.ino`
   - `examples/iot/raspberry_pi_bme280.py`
4. Testaa käppyröitä simulaattorilla (kehityskoneella):
   ```bash
   VERSO_URL=http://localhost:3000 VERSO_TOKEN=vrs_oma_avain npm run simulate:iot
   ```

MQTT-aiheet (kun profiili `mqtt` on käynnissä):
- `verso/<device_key>/telemetry` — JSON-payload (`{"readings":{"temperature":25.4,"humidity":61}}`)
- `verso/<device_key>/sensor/<sensor_key>` — yksittäinen lukuarvo (esim. `25.4`)
- `verso/<device_key>/cmd` — tulevat automaation ohjauskomennot

---

## Varmuuskopiointi

- **PostgreSQL-tietokanta**:
  ```bash
  docker compose exec -T verso-db pg_dump -U verso verso > verso_backup_$(date +%F).sql
  ```
- **Kasvikuvat (`/data/uploads`)**:
  ```bash
  docker run --rm -v gardenerr_verso_uploads:/data -v $(pwd):/backup alpine \
    tar czf /backup/verso_uploads_$(date +%F).tar.gz -C /data .
  ```

---

## Kehitys ja testaus paikallisesti

```bash
npm install
npm run typecheck
npm test
npm run build
npm run build:scripts
```

> **Huomio**: Lajikehaku käyttää maksuttomia julkisia rajapintoja (`fi.wikipedia.org`, `en.wikipedia.org`, `www.wikidata.org`, `api.gbif.org`). Mitään maksullisia AI-avaimia ei tarvita.
