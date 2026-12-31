import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { slugify } from "@/lib/varieties/parsers";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const varietySchema = z.object({
  name: z.string().trim().min(2).max(120),
  aliases: z.array(z.string().trim()).optional(),
  scientificName: z.string().trim().max(120).nullable().optional(),
  category: z
    .enum(["chili", "kurkku", "tomaatti", "paprika", "yrtti", "vihannes", "muu"])
    .default("muu"),
  speciesGroup: z
    .enum([
      "capsicum_annuum",
      "capsicum_chinense",
      "capsicum_baccatum",
      "capsicum_frutescens",
      "capsicum_pubescens",
      "cucumber",
      "tomato",
      "sweet_pepper",
      "herb",
      "vegetable",
      "other",
    ])
    .default("other"),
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
  source: z
    .enum(["builtin", "wikipedia", "wikidata", "gbif", "manual"])
    .default("manual"),
  sourceUrl: z.string().url().nullable().optional().or(z.literal("")),
  imageUrl: z.string().url().nullable().optional().or(z.literal("")),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const category = searchParams.get("category")?.trim() ?? "";

  const db = getDb();
  const rows = await db
    .select()
    .from(schema.varieties)
    .orderBy(asc(schema.varieties.name));

  const filtered = rows.filter((v) => {
    if (category && category !== "all" && v.category !== category) return false;
    if (!q) return true;
    const haystack = [
      v.name,
      v.scientificName ?? "",
      v.summary ?? "",
      ...(v.aliases ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  return NextResponse.json({ varieties: filtered });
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

  const parsed = varietySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  let slug = slugify(parsed.data.name);
  const [dup] = await db
    .select({ id: schema.varieties.id })
    .from(schema.varieties)
    .where(eq(schema.varieties.slug, slug))
    .limit(1);

  if (dup) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const d = parsed.data;
  const [created] = await db
    .insert(schema.varieties)
    .values({
      slug,
      name: d.name,
      aliases: d.aliases ?? [],
      scientificName: d.scientificName ?? null,
      category: d.category,
      speciesGroup: d.speciesGroup,
      summary: d.summary ?? null,
      shuMin: d.shuMin ?? null,
      shuMax: d.shuMax ?? null,
      germinationDaysMin: d.germinationDaysMin ?? null,
      germinationDaysMax: d.germinationDaysMax ?? null,
      germinationTempMinC: d.germinationTempMinC ?? null,
      germinationTempMaxC: d.germinationTempMaxC ?? null,
      daysToHarvestMin: d.daysToHarvestMin ?? null,
      daysToHarvestMax: d.daysToHarvestMax ?? null,
      tempDayMinC: d.tempDayMinC ?? null,
      tempDayMaxC: d.tempDayMaxC ?? null,
      tempNightMinC: d.tempNightMinC ?? null,
      humidityMinPct: d.humidityMinPct ?? null,
      humidityMaxPct: d.humidityMaxPct ?? null,
      lightHoursMin: d.lightHoursMin ?? null,
      lightHoursMax: d.lightHoursMax ?? null,
      potSizeLiters: d.potSizeLiters ?? null,
      plantHeightCm: d.plantHeightCm ?? null,
      wateringNotes: d.wateringNotes ?? null,
      fertilizingNotes: d.fertilizingNotes ?? null,
      soilNotes: d.soilNotes ?? null,
      source: d.source,
      sourceUrl: d.sourceUrl || null,
      imageUrl: d.imageUrl || null,
    })
    .returning();

  return NextResponse.json({ variety: created }, { status: 201 });
}
