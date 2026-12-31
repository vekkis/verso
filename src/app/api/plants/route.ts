import { NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/guards";
import { slugify } from "@/lib/varieties/parsers";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const createPlantSchema = z.object({
  name: z.string().trim().min(1, "Anna kasville nimi.").max(100),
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
    .default("germinating"),
  plantedAt: z.string().nullable().optional(),
  germinatedAt: z.string().nullable().optional(),
  seedSource: z.string().trim().max(160).nullable().optional(),
  substrate: z.string().trim().max(160).nullable().optional(),
  potSizeLiters: z.number().min(0.1).max(500).nullable().optional(),
  fertilizerPlan: z.string().trim().max(300).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  isPublic: z.boolean().default(true),
});

function parseOptionalDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  const { searchParams } = new URL(request.url);
  const season = searchParams.get("season");
  const zoneId = searchParams.get("zoneId");
  const category = searchParams.get("category");
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

  const db = getDb();
  const rows = await db
    .select({
      plant: schema.plants,
      variety: {
        id: schema.varieties.id,
        name: schema.varieties.name,
        scientificName: schema.varieties.scientificName,
        category: schema.varieties.category,
        shuMin: schema.varieties.shuMin,
        shuMax: schema.varieties.shuMax,
        imageUrl: schema.varieties.imageUrl,
      },
      zone: {
        id: schema.zones.id,
        slug: schema.zones.slug,
        name: schema.zones.name,
        zoneType: schema.zones.zoneType,
      },
    })
    .from(schema.plants)
    .leftJoin(
      schema.varieties,
      eq(schema.plants.varietyId, schema.varieties.id)
    )
    .leftJoin(schema.zones, eq(schema.plants.zoneId, schema.zones.id))
    .orderBy(desc(schema.plants.updatedAt));

  const visible = rows.filter((r) => {
    if (!user && !r.plant.isPublic) return false;
    if (season && season !== "all" && String(r.plant.seasonYear) !== season)
      return false;
    if (zoneId && zoneId !== "all" && r.plant.zoneId !== zoneId) return false;
    if (category && category !== "all" && r.variety?.category !== category)
      return false;
    if (status && status !== "all" && r.plant.status !== status) return false;
    if (q) {
      const hay = [
        r.plant.name,
        r.variety?.name ?? "",
        r.variety?.scientificName ?? "",
        r.zone?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Load cover photos & latest photo per plant
  const plantIds = visible.map((r) => r.plant.id);
  const photoMap = new Map<string, { thumbPath: string; filePath: string }>();
  if (plantIds.length > 0) {
    const photos = await db
      .select({
        id: schema.plantPhotos.id,
        plantId: schema.plantPhotos.plantId,
        thumbPath: schema.plantPhotos.thumbPath,
        filePath: schema.plantPhotos.filePath,
        isPublic: schema.plantPhotos.isPublic,
        takenAt: schema.plantPhotos.takenAt,
      })
      .from(schema.plantPhotos)
      .where(inArray(schema.plantPhotos.plantId, plantIds))
      .orderBy(desc(schema.plantPhotos.takenAt));

    const visiblePhotos = user ? photos : photos.filter((p) => p.isPublic);
    const byId = new Map(visiblePhotos.map((p) => [p.id, p]));
    for (const r of visible) {
      if (r.plant.coverPhotoId && byId.has(r.plant.coverPhotoId)) {
        const cover = byId.get(r.plant.coverPhotoId)!;
        photoMap.set(r.plant.id, {
          thumbPath: cover.thumbPath,
          filePath: cover.filePath,
        });
      } else {
        const latest = visiblePhotos.find((p) => p.plantId === r.plant.id);
        if (latest) {
          photoMap.set(r.plant.id, {
            thumbPath: latest.thumbPath,
            filePath: latest.filePath,
          });
        }
      }
    }
  }

  return NextResponse.json({
    plants: visible.map((r) => ({
      ...r.plant,
      variety: r.variety?.id ? r.variety : null,
      zone: r.zone?.id ? r.zone : null,
      coverPhoto: photoMap.get(r.plant.id) ?? null,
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

  const parsed = createPlantSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  const seasonYear = parsed.data.seasonYear ?? new Date().getFullYear();
  let slug = `${slugify(parsed.data.name)}-${seasonYear}`;
  const [dup] = await db
    .select({ id: schema.plants.id })
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);
  if (dup) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const plantedAt = parseOptionalDate(parsed.data.plantedAt);
  const germinatedAt = parseOptionalDate(parsed.data.germinatedAt);

  const [created] = await db
    .insert(schema.plants)
    .values({
      slug,
      name: parsed.data.name,
      seasonYear,
      varietyId: parsed.data.varietyId ?? null,
      zoneId: parsed.data.zoneId ?? null,
      ownerId: auth.user.id,
      status: parsed.data.status,
      plantedAt,
      germinatedAt,
      seedSource: parsed.data.seedSource || null,
      substrate: parsed.data.substrate || null,
      potSizeLiters: parsed.data.potSizeLiters ?? null,
      fertilizerPlan: parsed.data.fertilizerPlan || null,
      notes: parsed.data.notes || null,
      isPublic: parsed.data.isPublic,
    })
    .returning();

  // Add initial timeline entry
  await db.insert(schema.plantLogs).values({
    plantId: created.id,
    authorId: auth.user.id,
    eventType: "note",
    occurredAt: plantedAt ?? new Date(),
    title: "Kasvi lisätty Versoon",
    body: plantedAt
      ? `Kylvetty ${new Intl.DateTimeFormat("fi-FI").format(plantedAt)}.`
      : "Kasvatuksen seuranta aloitettu.",
    isPublic: created.isPublic,
  });

  return NextResponse.json({ plant: created }, { status: 201 });
}
