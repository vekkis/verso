import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/guards";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchZoneSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  zoneType: z
    .enum(["grow_tent", "indoor", "greenhouse", "balcony", "outdoor"])
    .optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  dimensionsCm: z.string().trim().max(60).nullable().optional(),
  lightingSpec: z.string().trim().max(160).nullable().optional(),
  targetTempMinC: z.number().min(-20).max(50).nullable().optional(),
  targetTempMaxC: z.number().min(-20).max(50).nullable().optional(),
  targetHumidityMinPct: z.number().int().min(0).max(100).nullable().optional(),
  targetHumidityMaxPct: z.number().int().min(0).max(100).nullable().optional(),
  targetVpdMinKpa: z.number().min(0).max(5).nullable().optional(),
  targetVpdMaxKpa: z.number().min(0).max(5).nullable().optional(),
  isPublic: z.boolean().optional(),
  isPublicTelemetry: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  const db = getDb();

  const [zone] = await db
    .select()
    .from(schema.zones)
    .where(isUuid(id) ? eq(schema.zones.id, id) : eq(schema.zones.slug, id))
    .limit(1);

  if (!zone) {
    return jsonError("Kasvatusaluetta ei löytynyt.", 404);
  }

  const isOwnerOrAdmin =
    user !== null && (zone.ownerId === user.id || user.role === "admin");

  if (!isOwnerOrAdmin && !zone.isPublic) {
    return jsonError("Kasvatusaluetta ei löytynyt.", 404);
  }

  return NextResponse.json({ zone });
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen aluetunniste.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = patchZoneSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.zones)
    .where(eq(schema.zones.id, id))
    .limit(1);

  if (!existing) return jsonError("Aluetta ei löytynyt.", 404);
  if (existing.ownerId !== auth.user.id && auth.user.role !== "admin") {
    return jsonError("Sinulla ei ole oikeutta muokata tätä aluetta.", 403);
  }

  const [updated] = await db
    .update(schema.zones)
    .set(parsed.data)
    .where(eq(schema.zones.id, id))
    .returning();

  return NextResponse.json({ zone: updated });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen aluetunniste.", 400);

  const db = getDb();
  const [existing] = await db
    .select({ ownerId: schema.zones.ownerId })
    .from(schema.zones)
    .where(eq(schema.zones.id, id))
    .limit(1);

  if (!existing) return jsonError("Aluetta ei löytynyt.", 404);
  if (existing.ownerId !== auth.user.id && auth.user.role !== "admin") {
    return jsonError("Sinulla ei ole oikeutta poistaa tätä aluetta.", 403);
  }

  await db.delete(schema.zones).where(eq(schema.zones.id, id));
  return NextResponse.json({ ok: true });
}
