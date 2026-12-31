import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth/guards";
import { deletePhotoFiles, processAndSavePhoto } from "@/lib/uploads/images";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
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
    return jsonError("Sinulla ei ole oikeutta lisätä kuvia tälle kasville.", 403);
  }

  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return jsonError("Valitse ladattava kuva.", 400);
  }

  const caption = form.get("caption")
    ? String(form.get("caption")).trim().slice(0, 300) || null
    : null;
  const isPublic = form.has("isPublic")
    ? String(form.get("isPublic")) !== "false"
    : plant.isPublic;
  const setAsCover = String(form.get("setAsCover")) === "true";

  let processed;
  try {
    processed = await processAndSavePhoto(file);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Kuvan käsittely epäonnistui.",
      400
    );
  }

  const [photo] = await db
    .insert(schema.plantPhotos)
    .values({
      plantId: plant.id,
      uploadedBy: auth.user.id,
      filePath: processed.filePath,
      thumbPath: processed.thumbPath,
      width: processed.width,
      height: processed.height,
      sizeBytes: processed.sizeBytes,
      caption,
      takenAt: processed.takenAt,
      isPublic,
    })
    .returning();

  await db.insert(schema.plantLogs).values({
    plantId: plant.id,
    authorId: auth.user.id,
    eventType: "photo",
    occurredAt: processed.takenAt,
    title: caption || "Uusi kasvukuva",
    isPublic,
  });

  if (setAsCover || !plant.coverPhotoId) {
    await db
      .update(schema.plants)
      .set({ coverPhotoId: photo.id, updatedAt: new Date() })
      .where(eq(schema.plants.id, plant.id));
  }

  return NextResponse.json({ photo }, { status: 201 });
}

export async function DELETE(
  request: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { slug } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const photoId = searchParams.get("photoId");
  if (!photoId || !isUuid(photoId)) {
    return jsonError("Virheellinen kuvatunniste.", 400);
  }

  const db = getDb();
  const [plant] = await db
    .select()
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);
  if (!plant) return jsonError("Kasvia ei löytynyt.", 404);

  const [deleted] = await db
    .delete(schema.plantPhotos)
    .where(
      and(
        eq(schema.plantPhotos.id, photoId),
        eq(schema.plantPhotos.plantId, plant.id)
      )
    )
    .returning();

  if (!deleted) return jsonError("Kuvaa ei löytynyt.", 404);

  await deletePhotoFiles(deleted.filePath, deleted.thumbPath);

  if (plant.coverPhotoId === deleted.id) {
    const [nextPhoto] = await db
      .select({ id: schema.plantPhotos.id })
      .from(schema.plantPhotos)
      .where(eq(schema.plantPhotos.plantId, plant.id))
      .limit(1);

    await db
      .update(schema.plants)
      .set({ coverPhotoId: nextPhoto?.id ?? null })
      .where(eq(schema.plants.id, plant.id));
  }

  return NextResponse.json({ ok: true });
}
