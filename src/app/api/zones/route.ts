import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/guards";
import { getZoneLatestSnapshot } from "@/lib/telemetry/queries";
import { slugify } from "@/lib/varieties/parsers";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const zoneSchema = z.object({
  name: z.string().trim().min(2).max(80),
  zoneType: z
    .enum(["grow_tent", "indoor", "greenhouse", "balcony", "outdoor"])
    .default("indoor"),
  description: z.string().trim().max(1000).nullable().optional(),
  dimensionsCm: z.string().trim().max(60).nullable().optional(),
  lightingSpec: z.string().trim().max(160).nullable().optional(),
  targetTempMinC: z.number().min(-20).max(50).nullable().optional(),
  targetTempMaxC: z.number().min(-20).max(50).nullable().optional(),
  targetHumidityMinPct: z.number().int().min(0).max(100).nullable().optional(),
  targetHumidityMaxPct: z.number().int().min(0).max(100).nullable().optional(),
  targetVpdMinKpa: z.number().min(0).max(5).nullable().optional(),
  targetVpdMaxKpa: z.number().min(0).max(5).nullable().optional(),
  isPublic: z.boolean().default(true),
  isPublicTelemetry: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  const { searchParams } = new URL(request.url);
  const withTelemetry = searchParams.get("telemetry") !== "false";

  const db = getDb();
  const rows = await db
    .select()
    .from(schema.zones)
    .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

  const visible = user ? rows : rows.filter((z) => z.isPublic);

  const enriched = await Promise.all(
    visible.map(async (z) => {
      const canSeeTelemetry = user !== null || z.isPublicTelemetry;
      const telemetry =
        withTelemetry && canSeeTelemetry
          ? await getZoneLatestSnapshot(z.id)
          : null;
      return { ...z, telemetry };
    })
  );

  return NextResponse.json({ zones: enriched });
}

export async function POST(request: Request) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Virheellinen pyyntö.", 400);
  }

  const parsed = zoneSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
  }

  const db = getDb();
  let slug = slugify(parsed.data.name);
  const [dup] = await db
    .select({ id: schema.zones.id })
    .from(schema.zones)
    .where(eq(schema.zones.slug, slug))
    .limit(1);
  if (dup) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const [created] = await db
    .insert(schema.zones)
    .values({ ...parsed.data, slug })
    .returning();

  return NextResponse.json({ zone: created }, { status: 201 });
}
