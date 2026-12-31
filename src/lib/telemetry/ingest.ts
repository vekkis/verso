import { and, asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { inferSensorMetadata } from "./sensor-meta";
import { calculateVpdKpa } from "./vpd";
import { evaluateAlertsForReading } from "./alerts";

export interface TelemetryIngestInput {
  device: {
    id: string;
    zoneId: string | null;
    name: string;
  };
  readings: Record<string, number>;
  recordedAt?: Date;
  batteryPct?: number;
  rssiDbm?: number;
  firmwareVersion?: string;
}

export interface TelemetryIngestResult {
  ingestedCount: number;
  derivedVpd: number | null;
  alertsTriggered: number;
  pendingCommands: Array<{
    id: string;
    commandType: string;
    payload: Record<string, unknown>;
    createdAt: string;
  }>;
}

export async function ingestTelemetry(
  input: TelemetryIngestInput
): Promise<TelemetryIngestResult> {
  const db = getDb();
  const recordedAt = input.recordedAt ?? new Date();

  let zoneName: string | null = null;
  if (input.device.zoneId) {
    const [zone] = await db
      .select({ name: schema.zones.name })
      .from(schema.zones)
      .where(eq(schema.zones.id, input.device.zoneId))
      .limit(1);
    zoneName = zone?.name ?? null;
  }

  const existingSensors = await db
    .select()
    .from(schema.sensors)
    .where(eq(schema.sensors.deviceId, input.device.id));

  const sensorByKey = new Map(existingSensors.map((s) => [s.sensorKey, s]));

  const ensureSensor = async (sensorKey: string, isDerived = false) => {
    const existing = sensorByKey.get(sensorKey);
    if (existing) return existing;

    const meta = inferSensorMetadata(sensorKey);
    const [inserted] = await db
      .insert(schema.sensors)
      .values({
        deviceId: input.device.id,
        zoneId: input.device.zoneId,
        sensorKey,
        label: meta.label,
        metricType: meta.metricType,
        unit: meta.unit,
        isDerived,
      })
      .onConflictDoNothing()
      .returning();

    if (inserted) {
      sensorByKey.set(sensorKey, inserted);
      return inserted;
    }

    const [fetched] = await db
      .select()
      .from(schema.sensors)
      .where(
        and(
          eq(schema.sensors.deviceId, input.device.id),
          eq(schema.sensors.sensorKey, sensorKey)
        )
      )
      .limit(1);

    if (!fetched) {
      throw new Error(`Anturin ${sensorKey} rekisteröinti epäonnistui.`);
    }
    sensorByKey.set(sensorKey, fetched);
    return fetched;
  };

  let tempValue: number | null = null;
  let humidityValue: number | null = null;
  let ingestedCount = 0;
  let alertsTriggered = 0;

  const readingsToInsert: Array<{
    sensorId: string;
    value: number;
    recordedAt: Date;
  }> = [];
  const sensorsForAlertEval: Array<{
    id: string;
    label: string;
    unit: string;
    value: number;
  }> = [];

  for (const [rawKey, rawVal] of Object.entries(input.readings)) {
    if (typeof rawVal !== "number" || !Number.isFinite(rawVal)) continue;
    const key = rawKey.trim().slice(0, 64);
    if (!key) continue;

    const sensor = await ensureSensor(key, false);
    readingsToInsert.push({
      sensorId: sensor.id,
      value: rawVal,
      recordedAt,
    });
    sensorsForAlertEval.push({
      id: sensor.id,
      label: sensor.label,
      unit: sensor.unit,
      value: rawVal,
    });
    ingestedCount += 1;

    if (tempValue === null && sensor.metricType === "temperature" && !key.includes("water") && !key.includes("soil")) {
      tempValue = rawVal;
    }
    if (humidityValue === null && sensor.metricType === "humidity") {
      humidityValue = rawVal;
    }
  }

  let derivedVpd: number | null = null;
  const hasExplicitVpd = Object.keys(input.readings).some(
    (k) => k.toLowerCase() === "vpd"
  );
  if (!hasExplicitVpd && tempValue !== null && humidityValue !== null) {
    derivedVpd = calculateVpdKpa(tempValue, humidityValue);
    const vpdSensor = await ensureSensor("vpd", true);
    readingsToInsert.push({
      sensorId: vpdSensor.id,
      value: derivedVpd,
      recordedAt,
    });
    sensorsForAlertEval.push({
      id: vpdSensor.id,
      label: vpdSensor.label,
      unit: vpdSensor.unit,
      value: derivedVpd,
    });
    ingestedCount += 1;
  }

  if (readingsToInsert.length > 0) {
    await db.insert(schema.telemetryReadings).values(readingsToInsert);
  }

  // Update device heartbeat metadata
  await db
    .update(schema.iotDevices)
    .set({
      lastSeenAt: new Date(),
      ...(typeof input.batteryPct === "number" ? { batteryPct: input.batteryPct } : {}),
      ...(typeof input.rssiDbm === "number" ? { rssiDbm: Math.round(input.rssiDbm) } : {}),
      ...(input.firmwareVersion ? { firmwareVersion: input.firmwareVersion.slice(0, 64) } : {}),
    })
    .where(eq(schema.iotDevices.id, input.device.id));

  for (const s of sensorsForAlertEval) {
    alertsTriggered += await evaluateAlertsForReading({
      sensorId: s.id,
      sensorLabel: s.label,
      unit: s.unit,
      value: s.value,
      zoneName,
    });
  }

  const pending = await db
    .select({
      id: schema.deviceCommands.id,
      commandType: schema.deviceCommands.commandType,
      payload: schema.deviceCommands.payload,
      createdAt: schema.deviceCommands.createdAt,
    })
    .from(schema.deviceCommands)
    .where(
      and(
        eq(schema.deviceCommands.deviceId, input.device.id),
        eq(schema.deviceCommands.status, "pending")
      )
    )
    .orderBy(asc(schema.deviceCommands.createdAt))
    .limit(10);

  if (pending.length > 0) {
    for (const cmd of pending) {
      await db
        .update(schema.deviceCommands)
        .set({ status: "sent" })
        .where(eq(schema.deviceCommands.id, cmd.id));
    }
  }

  return {
    ingestedCount,
    derivedVpd,
    alertsTriggered,
    pendingCommands: pending.map((p) => ({
      id: p.id,
      commandType: p.commandType,
      payload: p.payload,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}
