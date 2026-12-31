import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { generateDeviceApiToken } from "@/lib/auth/password";
import { slugify } from "@/lib/varieties/parsers";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const createDeviceSchema = z.object({
  name: z.string().trim().min(2, "Anna laitteelle nimi.").max(80),
  deviceKey: z.string().trim().min(2).max(60).optional(),
  zoneId: z.string().uuid().nullable().optional(),
  hardwareType: z.enum(["esp32", "raspberry_pi", "other"]).default("esp32"),
});

export async function GET() {
  const auth = await requireRole(["admin", "gardener", "viewer"]);
  if (auth.error) return auth.error;

  const db = getDb();
  const devices = await db
    .select({
      id: schema.iotDevices.id,
      ownerId: schema.iotDevices.ownerId,
      zoneId: schema.iotDevices.zoneId,
      name: schema.iotDevices.name,
      deviceKey: schema.iotDevices.deviceKey,
      hardwareType: schema.iotDevices.hardwareType,
      apiTokenPrefix: schema.iotDevices.apiTokenPrefix,
      firmwareVersion: schema.iotDevices.firmwareVersion,
      lastSeenAt: schema.iotDevices.lastSeenAt,
      batteryPct: schema.iotDevices.batteryPct,
      rssiDbm: schema.iotDevices.rssiDbm,
      isActive: schema.iotDevices.isActive,
      createdAt: schema.iotDevices.createdAt,
      zoneName: schema.zones.name,
    })
    .from(schema.iotDevices)
    .leftJoin(schema.zones, eq(schema.iotDevices.zoneId, schema.zones.id))
    .where(eq(schema.iotDevices.ownerId, auth.user.id))
    .orderBy(asc(schema.iotDevices.name));

  const sensors = await db
    .select()
    .from(schema.sensors)
    .orderBy(asc(schema.sensors.label));

  return NextResponse.json({
    devices: devices.map((d) => ({
      ...d,
      sensors: sensors.filter((s) => s.deviceId === d.id),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = createDeviceSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  if (parsed.data.zoneId) {
    const [z] = await db
      .select({ ownerId: schema.zones.ownerId })
      .from(schema.zones)
      .where(eq(schema.zones.id, parsed.data.zoneId))
      .limit(1);
    if (!z || (z.ownerId !== auth.user.id && auth.user.role !== "admin")) {
      return jsonError("Valittu kasvatusalue ei kuulu tilillesi.", 403);
    }
  }

  let deviceKey = slugify(parsed.data.deviceKey || `${auth.user.username}-${parsed.data.name}`);
  const [dup] = await db
    .select({ id: schema.iotDevices.id })
    .from(schema.iotDevices)
    .where(eq(schema.iotDevices.deviceKey, deviceKey))
    .limit(1);
  if (dup) {
    deviceKey = `${deviceKey}-${Date.now().toString(36).slice(-4)}`;
  }

  const token = generateDeviceApiToken();
  const [created] = await db
    .insert(schema.iotDevices)
    .values({
      ownerId: auth.user.id,
      name: parsed.data.name,
      deviceKey,
      zoneId: parsed.data.zoneId ?? null,
      hardwareType: parsed.data.hardwareType,
      apiTokenHash: token.tokenHash,
      apiTokenPrefix: token.tokenPrefix,
      isActive: true,
    })
    .returning({
      id: schema.iotDevices.id,
      zoneId: schema.iotDevices.zoneId,
      name: schema.iotDevices.name,
      deviceKey: schema.iotDevices.deviceKey,
      hardwareType: schema.iotDevices.hardwareType,
      apiTokenPrefix: schema.iotDevices.apiTokenPrefix,
      isActive: schema.iotDevices.isActive,
      createdAt: schema.iotDevices.createdAt,
    });

  return NextResponse.json(
    {
      device: created,
      apiToken: token.rawToken,
      mqttTopic: `verso/${created.deviceKey}/telemetry`,
    },
    { status: 201 }
  );
}
