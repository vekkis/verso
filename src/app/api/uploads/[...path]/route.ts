import path from "path";
import fs from "fs/promises";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { getUploadDir, isValidUploadPath } from "@/lib/uploads/images";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await ctx.params;
  const relPath = segments.join("/");

  if (!isValidUploadPath(relPath)) {
    return jsonError("Virheellinen kuvapolku.", 400);
  }

  const db = getDb();
  const isThumb = relPath.startsWith("thumb/");
  const rows = await db
    .select({
      photoIsPublic: schema.plantPhotos.isPublic,
      plantIsPublic: schema.plants.isPublic,
    })
    .from(schema.plantPhotos)
    .innerJoin(schema.plants, eq(schema.plantPhotos.plantId, schema.plants.id))
    .where(
      isThumb
        ? eq(schema.plantPhotos.thumbPath, relPath)
        : eq(schema.plantPhotos.filePath, relPath)
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    return jsonError("Kuvaa ei löytynyt.", 404);
  }

  if (!row.photoIsPublic || !row.plantIsPublic) {
    const user = await getSessionUser();
    if (!user) {
      return jsonError("Kuva ei ole julkinen.", 403);
    }
  }

  const fullPath = path.join(getUploadDir(), relPath);
  try {
    const data = await fs.readFile(fullPath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control":
          row.photoIsPublic && row.plantIsPublic
            ? "public, max-age=86400, stale-while-revalidate=604800"
            : "private, max-age=3600",
      },
    });
  } catch {
    return jsonError("Kuvatiedostoa ei löytynyt levyltä.", 404);
  }
}
