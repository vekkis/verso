import mqtt from "mqtt";
import { and, asc, eq } from "drizzle-orm";
import { getDb, closeDb, schema } from "../db";
import { ingestTelemetry } from "../lib/telemetry/ingest";

const BROKER_URL = process.env.MQTT_BROKER_URL || "mqtt://mosquitto:1883";
const MQTT_USERNAME = process.env.MQTT_USERNAME || undefined;
const MQTT_PASSWORD = process.env.MQTT_PASSWORD || undefined;
const COMMAND_POLL_MS = 5000;

async function handleTelemetryMessage(topic: string, rawPayload: string) {
  const db = getDb();

  // Pattern 1: verso/<device_key>/telemetry  -> JSON payload
  const jsonMatch = topic.match(/^verso\/([^/]+)\/telemetry$/);
  if (jsonMatch) {
    const deviceKey = jsonMatch[1];
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawPayload) as Record<string, unknown>;
    } catch {
      console.warn(`[verso:mqtt] Virheellinen JSON aiheessa ${topic}`);
      return;
    }

    const [device] = await db
      .select()
      .from(schema.iotDevices)
      .where(
        and(
          eq(schema.iotDevices.deviceKey, deviceKey),
          eq(schema.iotDevices.isActive, true)
        )
      )
      .limit(1);

    if (!device) {
      console.warn(`[verso:mqtt] Tuntematon tai poistettu laite: ${deviceKey}`);
      return;
    }

    const rawReadings = (parsed.readings ?? parsed) as Record<string, unknown>;
    const readings: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawReadings)) {
      if (["recorded_at", "battery_pct", "rssi_dbm", "firmware_version"].includes(k)) {
        continue;
      }
      if (typeof v === "number" && Number.isFinite(v)) {
        readings[k] = v;
      }
    }

    if (Object.keys(readings).length === 0) return;

    const recordedAt =
      typeof parsed.recorded_at === "string" &&
      !Number.isNaN(new Date(parsed.recorded_at).getTime())
        ? new Date(parsed.recorded_at)
        : new Date();

    const result = await ingestTelemetry({
      device: { id: device.id, zoneId: device.zoneId, name: device.name },
      readings,
      recordedAt,
      batteryPct:
        typeof parsed.battery_pct === "number" ? parsed.battery_pct : undefined,
      rssiDbm: typeof parsed.rssi_dbm === "number" ? parsed.rssi_dbm : undefined,
      firmwareVersion:
        typeof parsed.firmware_version === "string"
          ? parsed.firmware_version
          : undefined,
    });

    console.log(
      `[verso:mqtt] Tallennettu ${result.ingestedCount} arvoa laitteelta ${deviceKey}` +
        (result.derivedVpd !== null ? ` (VPD ${result.derivedVpd} kPa)` : "")
    );
    return;
  }

  // Pattern 2: verso/<device_key>/sensor/<sensor_key>  -> raw number
  const singleMatch = topic.match(/^verso\/([^/]+)\/sensor\/([^/]+)$/);
  if (singleMatch) {
    const [, deviceKey, sensorKey] = singleMatch;
    const numericVal = Number(rawPayload.trim());
    if (!Number.isFinite(numericVal)) return;

    const [device] = await db
      .select()
      .from(schema.iotDevices)
      .where(
        and(
          eq(schema.iotDevices.deviceKey, deviceKey),
          eq(schema.iotDevices.isActive, true)
        )
      )
      .limit(1);

    if (!device) return;

    await ingestTelemetry({
      device: { id: device.id, zoneId: device.zoneId, name: device.name },
      readings: { [sensorKey]: numericVal },
    });
  }
}

async function main() {
  console.log(`[verso:mqtt] Yhdistetään brokeriin ${BROKER_URL}...`);
  const client = mqtt.connect(BROKER_URL, {
    username: MQTT_USERNAME,
    password: MQTT_PASSWORD,
    reconnectPeriod: 5000,
    clean: true,
  });

  client.on("connect", () => {
    console.log("[verso:mqtt] Yhdistetty! Tilataan aiheet verso/+/telemetry ja verso/+/sensor/+");
    client.subscribe(["verso/+/telemetry", "verso/+/sensor/+"], (err) => {
      if (err) console.error("[verso:mqtt] Tilausvirhe:", err.message);
    });
  });

  client.on("message", (topic, payload) => {
    void handleTelemetryMessage(topic, payload.toString("utf8")).catch((err) => {
      console.error("[verso:mqtt] Käsittelyvirhe:", err);
    });
  });

  client.on("error", (err) => {
    console.error("[verso:mqtt] Yhteysvirhe:", err.message);
  });

  // Poll pending automation commands and publish to MQTT
  const pollTimer = setInterval(async () => {
    if (!client.connected) return;
    try {
      const db = getDb();
      const pending = await db
        .select({
          id: schema.deviceCommands.id,
          commandType: schema.deviceCommands.commandType,
          payload: schema.deviceCommands.payload,
          deviceKey: schema.iotDevices.deviceKey,
        })
        .from(schema.deviceCommands)
        .innerJoin(
          schema.iotDevices,
          eq(schema.deviceCommands.deviceId, schema.iotDevices.id)
        )
        .where(eq(schema.deviceCommands.status, "pending"))
        .orderBy(asc(schema.deviceCommands.createdAt))
        .limit(20);

      for (const cmd of pending) {
        const topic = `verso/${cmd.deviceKey}/cmd`;
        client.publish(
          topic,
          JSON.stringify({
            id: cmd.id,
            commandType: cmd.commandType,
            payload: cmd.payload,
          })
        );
        await db
          .update(schema.deviceCommands)
          .set({ status: "sent" })
          .where(eq(schema.deviceCommands.id, cmd.id));
      }
    } catch (err) {
      console.error("[verso:mqtt] Komentojen nouto epäonnistui:", err);
    }
  }, COMMAND_POLL_MS);

  const shutdown = async () => {
    clearInterval(pollTimer);
    client.end(true);
    await closeDb();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[verso:mqtt] Kriittinen virhe:", err);
  process.exit(1);
});
