import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { generateDeviceApiToken } from "@/lib/auth/password";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchDeviceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  zoneId: z.string().uuid().nullable().optional(),
  hardwareType: z.enum(["esp32", "raspberry_pi", "other"]).optional(),
  isActive: z.boolean().optional(),
  rotateToken: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen laitetunniste.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = patchDeviceSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [existing] = await db
    .select({ ownerId: schema.iotDevices.ownerId })
    .from(schema.iotDevices)
    .where(eq(schema.iotDevices.id, id))
    .limit(1);

  if (!existing) return jsonError("Laitetta ei löytynyt.", 404);
  if (existing.ownerId !== auth.user.id && auth.user.role !== "admin") {
    return jsonError("Sinulla ei ole oikeutta muokata tätä laitetta.", 403);
  }

  const updates: Partial<typeof schema.iotDevices.$inferInsert> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.zoneId !== undefined) updates.zoneId = parsed.data.zoneId;
  if (parsed.data.hardwareType !== undefined)
    updates.hardwareType = parsed.data.hardwareType;
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;

  let newRawToken: string | null = null;
  if (parsed.data.rotateToken) {
    const token = generateDeviceApiToken();
    updates.apiTokenHash = token.tokenHash;
    updates.apiTokenPrefix = token.tokenPrefix;
    newRawToken = token.rawToken;
  }

  const [updated] = await db
    .update(schema.iotDevices)
    .set(updates)
    .where(eq(schema.iotDevices.id, id))
    .returning({
      id: schema.iotDevices.id,
      zoneId: schema.iotDevices.zoneId,
      name: schema.iotDevices.name,
      deviceKey: schema.iotDevices.deviceKey,
      hardwareType: schema.iotDevices.hardwareType,
      apiTokenPrefix: schema.iotDevices.apiTokenPrefix,
      isActive: schema.iotDevices.isActive,
      lastSeenAt: schema.iotDevices.lastSeenAt,
    });

  if (parsed.data.zoneId !== undefined) {
    await db
      .update(schema.sensors)
      .set({ zoneId: parsed.data.zoneId })
      .where(eq(schema.sensors.deviceId, id));
  }

  return NextResponse.json({
    device: updated,
    ...(newRawToken ? { apiToken: newRawToken } : {}),
  });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen laitetunniste.", 400);

  const db = getDb();
  const [existing] = await db
    .select({ ownerId: schema.iotDevices.ownerId })
    .from(schema.iotDevices)
    .where(eq(schema.iotDevices.id, id))
    .limit(1);

  if (!existing) return jsonError("Laitetta ei löytynyt.", 404);
  if (existing.ownerId !== auth.user.id && auth.user.role !== "admin") {
    return jsonError("Sinulla ei ole oikeutta poistaa tätä laitetta.", 403);
  }

  await db.delete(schema.iotDevices).where(eq(schema.iotDevices.id, id));
  return NextResponse.json({ ok: true });
}
