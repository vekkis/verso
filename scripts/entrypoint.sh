#!/bin/sh
set -eu

echo "[verso] Ajetaan tietokantamigraatiot..."
node /app/dist/migrate.cjs

echo "[verso] Tarkistetaan ja lisätään aloitustiedot (seed)..."
node /app/dist/seed.cjs

echo "[verso] Käynnistetään Next.js-palvelin..."
exec node /app/server.js
