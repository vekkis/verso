import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { SensorMetricType } from "@/db/schema";

export type TelemetryRange = "6h" | "24h" | "7d" | "30d" | "all";

export interface TelemetryPoint {
  ts: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

export interface SensorSeries {
  id: string;
  sensorKey: string;
  label: string;
  metricType: SensorMetricType;
  unit: string;
  isDerived: boolean;
  plantId: string | null;
  latestValue: number | null;
  latestAt: string | null;
  points: TelemetryPoint[];
}

export interface ZoneLatestSummary {
  zoneId: string;
  deviceCount: number;
  onlineCount: number;
  lastSeenAt: string | null;
  activeAlerts: number;
  readings: Array<{
    sensorId: string;
    sensorKey: string;
    label: string;
    metricType: SensorMetricType;
    unit: string;
    value: number;
    recordedAt: string;
    isDerived: boolean;
    plantId: string | null;
  }>;
}

const RANGE_CONFIG: Record<
  TelemetryRange,
  { windowMs: number | null; bucketSeconds: number }
> = {
  "6h": { windowMs: 6 * 3600_000, bucketSeconds: 180 }, // 3 min (~120 pts)
  "24h": { windowMs: 24 * 3600_000, bucketSeconds: 600 }, // 10 min (~144 pts)
  "7d": { windowMs: 7 * 86_400_000, bucketSeconds: 3600 }, // 1 h (~168 pts)
  "30d": { windowMs: 30 * 86_400_000, bucketSeconds: 14_400 }, // 4 h (~180 pts)
  all: { windowMs: null, bucketSeconds: 43_200 }, // 12 h
};

const ONLINE_THRESHOLD_MS = 15 * 60_000;

export async function getZoneLatestSnapshot(
  zoneId: string
): Promise<ZoneLatestSummary> {
  const db = getDb();

  const devices = await db
    .select({
      id: schema.iotDevices.id,
      lastSeenAt: schema.iotDevices.lastSeenAt,
      isActive: schema.iotDevices.isActive,
    })
    .from(schema.iotDevices)
    .where(
      and(
        eq(schema.iotDevices.zoneId, zoneId),
        eq(schema.iotDevices.isActive, true)
      )
    );

  const now = Date.now();
  let onlineCount = 0;
  let lastSeenAt: Date | null = null;
  for (const d of devices) {
    if (d.lastSeenAt) {
      if (!lastSeenAt || d.lastSeenAt > lastSeenAt) lastSeenAt = d.lastSeenAt;
      if (now - d.lastSeenAt.getTime() <= ONLINE_THRESHOLD_MS) {
        onlineCount += 1;
      }
    }
  }

  const zoneSensors = await db
    .select()
    .from(schema.sensors)
    .where(eq(schema.sensors.zoneId, zoneId));

  if (zoneSensors.length === 0) {
    return {
      zoneId,
      deviceCount: devices.length,
      onlineCount,
      lastSeenAt: lastSeenAt?.toISOString() ?? null,
      activeAlerts: 0,
      readings: [],
    };
  }

  const sensorIds = zoneSensors.map((s) => s.id);
  const readings: ZoneLatestSummary["readings"] = [];

  for (const s of zoneSensors) {
    const [latest] = await db
      .select({
        value: schema.telemetryReadings.value,
        recordedAt: schema.telemetryReadings.recordedAt,
      })
      .from(schema.telemetryReadings)
      .where(eq(schema.telemetryReadings.sensorId, s.id))
      .orderBy(desc(schema.telemetryReadings.recordedAt))
      .limit(1);

    if (latest) {
      readings.push({
        sensorId: s.id,
        sensorKey: s.sensorKey,
        label: s.label,
        metricType: s.metricType,
        unit: s.unit,
        value: Math.round(latest.value * 100) / 100,
        recordedAt: latest.recordedAt.toISOString(),
        isDerived: s.isDerived,
        plantId: s.plantId,
      });
    }
  }

  const alertRows = await db
    .select({ id: schema.alertEvents.id })
    .from(schema.alertEvents)
    .where(
      and(
        inArray(schema.alertEvents.sensorId, sensorIds),
        isNull(schema.alertEvents.acknowledgedAt)
      )
    );

  return {
    zoneId,
    deviceCount: devices.length,
    onlineCount,
    lastSeenAt: lastSeenAt?.toISOString() ?? null,
    activeAlerts: alertRows.length,
    readings,
  };
}

export async function getZoneTelemetrySeries(
  zoneId: string,
  range: TelemetryRange = "24h"
): Promise<{
  range: TelemetryRange;
  bucketSeconds: number;
  series: SensorSeries[];
}> {
  const db = getDb();
  const cfg = RANGE_CONFIG[range] ?? RANGE_CONFIG["24h"];
  const sinceDate = cfg.windowMs ? new Date(Date.now() - cfg.windowMs) : null;

  const zoneSensors = await db
    .select()
    .from(schema.sensors)
    .where(eq(schema.sensors.zoneId, zoneId));

  const series: SensorSeries[] = [];

  for (const s of zoneSensors) {
    const whereClause = sinceDate
      ? sql`sensor_id = ${s.id} AND recorded_at >= ${sinceDate}`
      : sql`sensor_id = ${s.id}`;

    const rows = await db.execute<{
      bucket_ts: Date | string;
      avg_val: number;
      min_val: number;
      max_val: number;
      cnt: string;
    }>(sql`
      SELECT
        to_timestamp(floor(extract(epoch from recorded_at) / ${cfg.bucketSeconds}) * ${cfg.bucketSeconds}) AS bucket_ts,
        avg(value)::double precision AS avg_val,
        min(value)::double precision AS min_val,
        max(value)::double precision AS max_val,
        count(*)::text AS cnt
      FROM telemetry_readings
      WHERE ${whereClause}
      GROUP BY bucket_ts
      ORDER BY bucket_ts ASC
    `);

    const [latest] = await db
      .select({
        value: schema.telemetryReadings.value,
        recordedAt: schema.telemetryReadings.recordedAt,
      })
      .from(schema.telemetryReadings)
      .where(eq(schema.telemetryReadings.sensorId, s.id))
      .orderBy(desc(schema.telemetryReadings.recordedAt))
      .limit(1);

    const points: TelemetryPoint[] = (rows.rows ?? []).map((r) => ({
      ts: new Date(r.bucket_ts).toISOString(),
      avg: Math.round(Number(r.avg_val) * 100) / 100,
      min: Math.round(Number(r.min_val) * 100) / 100,
      max: Math.round(Number(r.max_val) * 100) / 100,
      count: Number.parseInt(r.cnt, 10) || 1,
    }));

    series.push({
      id: s.id,
      sensorKey: s.sensorKey,
      label: s.label,
      metricType: s.metricType,
      unit: s.unit,
      isDerived: s.isDerived,
      plantId: s.plantId,
      latestValue: latest ? Math.round(latest.value * 100) / 100 : null,
      latestAt: latest ? latest.recordedAt.toISOString() : null,
      points,
    });
  }

  return {
    range,
    bucketSeconds: cfg.bucketSeconds,
    series,
  };
}
