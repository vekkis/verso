import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import {
  getZoneTelemetrySeries,
  type TelemetryRange,
} from "@/lib/telemetry/queries";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const ALLOWED_RANGES = new Set<TelemetryRange>(["6h", "24h", "7d", "30d", "all"]);

export async function GET(
  request: Request,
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

  if (!zone) return jsonError("Aluetta ei löytynyt.", 404);
  if (!user && (!zone.isPublic || !zone.isPublicTelemetry)) {
    return jsonError("Tämän alueen mittaustiedot eivät ole julkisia.", 403);
  }

  const { searchParams } = new URL(request.url);
  const rawRange = (searchParams.get("range") ?? "24h") as TelemetryRange;
  const range: TelemetryRange = ALLOWED_RANGES.has(rawRange) ? rawRange : "24h";

  const data = await getZoneTelemetrySeries(zone.id, range);
  return NextResponse.json({
    zone: {
      id: zone.id,
      slug: zone.slug,
      name: zone.name,
      targetTempMinC: zone.targetTempMinC,
      targetTempMaxC: zone.targetTempMaxC,
      targetHumidityMinPct: zone.targetHumidityMinPct,
      targetHumidityMaxPct: zone.targetHumidityMaxPct,
      targetVpdMinKpa: zone.targetVpdMinKpa,
      targetVpdMaxKpa: zone.targetVpdMaxKpa,
    },
    ...data,
  });
}
