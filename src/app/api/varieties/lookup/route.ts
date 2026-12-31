import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { lookupVarietyExternal } from "@/lib/varieties/external-lookup";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const includeExternal = searchParams.get("external") === "true";

  if (q.length < 2) {
    return jsonError("Anna vähintään 2 merkkiä hakusanaksi.", 400);
  }

  const lower = q.toLowerCase();
  const db = getDb();
  const all = await db
    .select()
    .from(schema.varieties)
    .orderBy(asc(schema.varieties.name));

  const local = all
    .filter((v) => {
      const hay = [
        v.name,
        v.scientificName ?? "",
        v.summary ?? "",
        ...(v.aliases ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(lower);
    })
    .slice(0, 12);

  let external = null;
  if (includeExternal) {
    external = await lookupVarietyExternal(q);
  }

  return NextResponse.json({ query: q, local, external });
}
