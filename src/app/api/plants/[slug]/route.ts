import { NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/guards";
import { STATUS_LABELS } from "@/lib/labels";
import { deletePhotoFiles } from "@/lib/uploads/images";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchPlantSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  seasonYear: z.number().int().min(2000).max(2100).optional(),
  varietyId: z.string().uuid().nullable().optional(),
  zoneId: z.string().uuid().nullable().optional(),
  status: z
    .enum([
      "planned",
      "germinating",
      "seedling",
      "vegetative",
      "flowering",
      "fruiting",
      "overwintering",
      "archived",
    ])
    .optional(),
  plantedAt: z.string().nullable().optional(),
  germinatedAt: z.string().nullable().optional(),
  transplantedAt: z.string().nullable().optional(),
  seedSource: z.string().trim().max(160).nullable().optional(),
  substrate: z.string().trim().max(160).nullable().optional(),
  potSizeLiters: z.number().min(0.1).max(500).nullable().optional(),
  fertilizerPlan: z.string().trim().max(300).nullable().optional(),
  coverPhotoId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  isPublic: z.boolean().optional(),
  logTransition: z.boolean().default(true),
});

function parseOptionalDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const { slug } = await ctx.params;
  const user = await getSessionUser();
  const db = getDb();

  const [plant] = await db
    .select()
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);

  if (!plant || (!user && !plant.isPublic)) {
    return jsonError("Kasvia ei löytynyt.", 404);
  }

  const variety = plant.varietyId
    ? (
        await db
          .select()
          .from(schema.varieties)
          .where(eq(schema.varieties.id, plant.varietyId))
          .limit(1)
      )[0] ?? null
    : null;

  const zone = plant.zoneId
    ? (
        await db
          .select()
          .from(schema.zones)
          .where(eq(schema.zones.id, plant.zoneId))
          .limit(1)
      )[0] ?? null
    : null;

  const allLogs = await db
    .select({
      log: schema.plantLogs,
      authorName: schema.users.displayName,
    })
    .from(schema.plantLogs)
    .leftJoin(schema.users, eq(schema.plantLogs.authorId, schema.users.id))
    .where(eq(schema.plantLogs.plantId, plant.id))
    .orderBy(desc(schema.plantLogs.occurredAt), desc(schema.plantLogs.createdAt));

  const logs = (user ? allLogs : allLogs.filter((l) => l.log.isPublic)).map(
    (r) => ({ ...r.log, authorName: r.authorName })
  );

  const allPhotos = await db
    .select()
    .from(schema.plantPhotos)
    .where(eq(schema.plantPhotos.plantId, plant.id))
    .orderBy(desc(schema.plantPhotos.takenAt));

  const photos = user ? allPhotos : allPhotos.filter((p) => p.isPublic);

  return NextResponse.json({
    plant: { ...plant, variety, zone },
    logs,
    photos,
  });
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { slug } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = patchPlantSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);

  if (!existing) return jsonError("Kasvia ei löytynyt.", 404);
  if (existing.ownerId && existing.ownerId !== auth.user.id && auth.user.role !== "admin") {
    return jsonError("Sinulla ei ole oikeutta muokata tätä kasvia.", 403);
  }

  const d = parsed.data;
  const updates: Partial<typeof schema.plants.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (d.name !== undefined) updates.name = d.name;
  if (d.seasonYear !== undefined) updates.seasonYear = d.seasonYear;
  if (d.varietyId !== undefined) updates.varietyId = d.varietyId;
  if (d.zoneId !== undefined) updates.zoneId = d.zoneId;
  if (d.status !== undefined) updates.status = d.status;
  if (d.plantedAt !== undefined) updates.plantedAt = parseOptionalDate(d.plantedAt);
  if (d.germinatedAt !== undefined)
    updates.germinatedAt = parseOptionalDate(d.germinatedAt);
  if (d.transplantedAt !== undefined)
    updates.transplantedAt = parseOptionalDate(d.transplantedAt);
  if (d.seedSource !== undefined) updates.seedSource = d.seedSource || null;
  if (d.substrate !== undefined) updates.substrate = d.substrate || null;
  if (d.potSizeLiters !== undefined) updates.potSizeLiters = d.potSizeLiters;
  if (d.fertilizerPlan !== undefined)
    updates.fertilizerPlan = d.fertilizerPlan || null;
  if (d.coverPhotoId !== undefined) updates.coverPhotoId = d.coverPhotoId;
  if (d.notes !== undefined) updates.notes = d.notes || null;
  if (d.isPublic !== undefined) updates.isPublic = d.isPublic;

  if (d.status === "seedling" && !existing.germinatedAt && !d.germinatedAt) {
    updates.germinatedAt = new Date();
  }

  const [updated] = await db
    .update(schema.plants)
    .set(updates)
    .where(eq(schema.plants.id, existing.id))
    .returning();

  // Auto-log zone moves & stage transitions
  if (d.logTransition && d.zoneId !== undefined && d.zoneId !== existing.zoneId) {
    const fromZone = existing.zoneId
      ? (
          await db
            .select({ name: schema.zones.name })
            .from(schema.zones)
            .where(eq(schema.zones.id, existing.zoneId))
            .limit(1)
        )[0]?.name
      : null;
    const toZone = d.zoneId
      ? (
          await db
            .select({ name: schema.zones.name })
            .from(schema.zones)
            .where(eq(schema.zones.id, d.zoneId))
            .limit(1)
        )[0]?.name
      : null;

    await db.insert(schema.plantLogs).values({
      plantId: existing.id,
      authorId: auth.user.id,
      eventType: "zone_move",
      title: `Siirto: ${fromZone ?? "Ei aluetta"} → ${toZone ?? "Ei aluetta"}`,
      metrics: {
        fromZoneName: fromZone ?? undefined,
        toZoneName: toZone ?? undefined,
      },
      isPublic: updated.isPublic,
    });
  }

  if (d.logTransition && d.status !== undefined && d.status !== existing.status) {
    await db.insert(schema.plantLogs).values({
      plantId: existing.id,
      authorId: auth.user.id,
      eventType: d.status === "flowering" ? "flowering" : "note",
      title: `Kasvuvaihe päivitetty: ${STATUS_LABELS[d.status]}`,
      body: `${STATUS_LABELS[existing.status]} → ${STATUS_LABELS[d.status]}`,
      metrics: { fromStatus: existing.status, toStatus: d.status },
      isPublic: updated.isPublic,
    });
  }

  return NextResponse.json({ plant: updated });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { slug } = await ctx.params;
  const db = getDb();
  const [plant] = await db
    .select()
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);

  if (!plant) return jsonError("Kasvia ei löytynyt.", 404);
  if (plant.ownerId && plant.ownerId !== auth.user.id && auth.user.role !== "admin") {
    return jsonError("Sinulla ei ole oikeutta poistaa tätä kasvia.", 403);
  }

  const photos = await db
    .select({
      filePath: schema.plantPhotos.filePath,
      thumbPath: schema.plantPhotos.thumbPath,
    })
    .from(schema.plantPhotos)
    .where(eq(schema.plantPhotos.plantId, plant.id));

  await db.delete(schema.plants).where(eq(schema.plants.id, plant.id));
  await Promise.all(
    photos.map((p) => deletePhotoFiles(p.filePath, p.thumbPath))
  );

  return NextResponse.json({ ok: true });
}
