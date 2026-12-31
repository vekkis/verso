/**
 * Simuloi kasvatusteltan 48 tunnin olosuhdedataa (lämpö, kosteus, maankosteus, valo).
 *
 * Käyttö:
 *   VERSO_TOKEN=vrs_... VERSO_URL=http://localhost:3000 npx tsx scripts/simulate-telemetry.ts
 */

const BASE_URL = (process.env.VERSO_URL || "http://localhost:3000").replace(/\/$/, "");
const TOKEN = process.env.VERSO_TOKEN;
const HOURS = Number(process.env.SIM_HOURS || 48);
const STEP_MINUTES = Number(process.env.SIM_STEP_MIN || 30);

if (!TOKEN) {
  console.error("Aseta VERSO_TOKEN ympäristömuuttuja (esim. VERSO_TOKEN=vrs_... npm run simulate:iot)");
  process.exit(1);
}

async function main() {
  const now = Date.now();
  const totalSteps = Math.floor((HOURS * 60) / STEP_MINUTES);
  console.log(`Lähetetään ${totalSteps} mittauspistettä (${HOURS} h) osoitteeseen ${BASE_URL}/api/v1/telemetry`);

  let sent = 0;
  for (let i = totalSteps; i >= 0; i--) {
    const ts = new Date(now - i * STEP_MINUTES * 60_000);
    const hour = ts.getHours() + ts.getMinutes() / 60;
    const lightsOn = hour >= 6 && hour < 22 ? 1 : 0;

    // Realistic grow tent cycle: warmer & slightly drier with LED on
    const wave = Math.sin(((hour - 6) / 16) * Math.PI);
    const jitter = () => (Math.random() - 0.5) * 0.6;
    const temperature = lightsOn
      ? 23.8 + Math.max(0, wave) * 3.4 + jitter()
      : 19.6 + Math.sin(hour) * 0.5 + jitter();
    const humidity = lightsOn
      ? 59 - Math.max(0, wave) * 8 + jitter() * 2.2
      : 68 + jitter() * 2.0;

    // Soil moisture gradually declines and jumps up once (simulating watering)
    const elapsedRatio = (totalSteps - i) / Math.max(1, totalSteps);
    const watered = elapsedRatio > 0.65 ? 24 : 0;
    const soilMoisture1 = Math.min(
      85,
      Math.max(28, 66 - elapsedRatio * 34 + watered + jitter())
    );

    const body = {
      recorded_at: ts.toISOString(),
      battery_pct: 94,
      rssi_dbm: -56 + Math.round((Math.random() - 0.5) * 4),
      firmware_version: "sim-1.0",
      readings: {
        temperature: Math.round(temperature * 10) / 10,
        humidity: Math.round(humidity * 10) / 10,
        soil_moisture_1: Math.round(soilMoisture1 * 10) / 10,
        light_state: lightsOn,
      },
    };

    const res = await fetch(`${BASE_URL}/api/v1/telemetry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`HTTP ${res.status}: ${txt}`);
    }
    sent += 1;
  }

  console.log(`Valmis! Lähetetty ${sent} aikaleimattua mittausta.`);
}

main().catch((err) => {
  console.error("Virhe simuloinnissa:", err);
  process.exit(1);
});
