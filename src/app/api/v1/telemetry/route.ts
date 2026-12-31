import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sha256Hex } from "@/lib/auth/password";
import { ingestTelemetry } from "@/lib/telemetry/ingest";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const telemetryPayloadSchema = z.object({
  recorded_at: z.string().optional(),
  battery_pct: z.number().min(0).max(100).optional(),
  rssi_dbm: z.number().min(-150).max(10).optional(),
  firmware_version: z.string().max(64).optional(),
  readings: z
    .record(z.number().finite())
    .refine((obj) => Object.keys(obj).length > 0, {
      message: "Anna vähintään yksi mittausarvo readings-kentässä.",
    }),
});

function extractDeviceToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  const apiKey = request.headers.get("x-api-key");
  return apiKey ? apiKey.trim() : null;
}

export async function POST(request: Request) {
  const rawToken = extractDeviceToken(request);
  if (!rawToken) {
    return jsonError(
      "API-avain puuttuu. Lisää header Authorization: Bearer vrs_...",
      401
    );
  }

  const tokenHash = sha256Hex(rawToken);
  const db = getDb();
  const [device] = await db
    .select()
    .from(schema.iotDevices)
    .where(eq(schema.iotDevices.apiTokenHash, tokenHash))
    .limit(1);

  if (!device || !device.isActive) {
    return jsonError("Virheellinen tai poistettu käytöstä oleva laiteavain.", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen JSON-runko.", 400);
  }

  const parsed = telemetryPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset mittaustiedot.", 400);
  }

  let recordedAt = new Date();
  if (parsed.data.recorded_at) {
    const d = new Date(parsed.data.recorded_at);
    if (!Number.isNaN(d.getTime())) recordedAt = d;
  }

  const result = await ingestTelemetry({
    device: {
      id: device.id,
      zoneId: device.zoneId,
      name: device.name,
    },
    readings: parsed.data.readings,
    recordedAt,
    batteryPct: parsed.data.battery_pct,
    rssiDbm: parsed.data.rssi_dbm,
    firmwareVersion: parsed.data.firmware_version,
  });

  return NextResponse.json({
    ok: true,
    deviceKey: device.deviceKey,
    ingestedCount: result.ingestedCount,
    derivedVpd: result.derivedVpd,
    alertsTriggered: result.alertsTriggered,
    commands: result.pendingCommands,
  });
}
