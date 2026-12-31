import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchVarietySchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  scientificName: z.string().trim().max(120).nullable().optional(),
  category: z
    .enum(["chili", "kurkku", "tomaatti", "paprika", "yrtti", "vihannes", "muu"])
    .optional(),
  summary: z.string().trim().max(2000).nullable().optional(),
  shuMin: z.number().int().min(0).max(5_000_000).nullable().optional(),
  shuMax: z.number().int().min(0).max(5_000_000).nullable().optional(),
  germinationDaysMin: z.number().int().min(1).max(120).nullable().optional(),
  germinationDaysMax: z.number().int().min(1).max(120).nullable().optional(),
  germinationTempMinC: z.number().min(0).max(45).nullable().optional(),
  germinationTempMaxC: z.number().min(0).max(45).nullable().optional(),
  daysToHarvestMin: z.number().int().min(10).max(400).nullable().optional(),
  daysToHarvestMax: z.number().int().min(10).max(400).nullable().optional(),
  tempDayMinC: z.number().min(0).max(45).nullable().optional(),
  tempDayMaxC: z.number().min(0).max(45).nullable().optional(),
  tempNightMinC: z.number().min(0).max(40).nullable().optional(),
  humidityMinPct: z.number().int().min(10).max(100).nullable().optional(),
  humidityMaxPct: z.number().int().min(10).max(100).nullable().optional(),
  lightHoursMin: z.number().int().min(0).max(24).nullable().optional(),
  lightHoursMax: z.number().int().min(0).max(24).nullable().optional(),
  potSizeLiters: z.number().min(0.5).max(500).nullable().optional(),
  plantHeightCm: z.number().int().min(5).max(500).nullable().optional(),
  wateringNotes: z.string().trim().max(1000).nullable().optional(),
  fertilizingNotes: z.string().trim().max(1000).nullable().optional(),
  soilNotes: z.string().trim().max(1000).nullable().optional(),
});

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen lajiketunniste.", 400);

  const db = getDb();
  const [variety] = await db
    .select()
    .from(schema.varieties)
    .where(eq(schema.varieties.id, id))
    .limit(1);

  if (!variety) return jsonError("Lajiketta ei löytynyt.", 404);
  return NextResponse.json({ variety });
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen lajiketunniste.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = patchVarietySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [updated] = await db
    .update(schema.varieties)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(schema.varieties.id, id))
    .returning();

  if (!updated) return jsonError("Lajiketta ei löytynyt.", 404);
  return NextResponse.json({ variety: updated });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!isUuid(id)) return jsonError("Virheellinen lajiketunniste.", 400);

  const db = getDb();
  await db.delete(schema.varieties).where(eq(schema.varieties.id, id));
  return NextResponse.json({ ok: true });
}
