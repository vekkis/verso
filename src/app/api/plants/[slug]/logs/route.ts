import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { LogEventType, PlantLogMetrics } from "@/db/schema";
import { requireRole } from "@/lib/auth/guards";
import { processAndSavePhoto } from "@/lib/uploads/images";
import { isUuid, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

const eventTypes = [
  "note",
  "watering",
  "fertilizing",
  "repotting",
  "pruning",
  "zone_move",
  "pest_treatment",
  "flowering",
  "harvest",
  "measurement",
  "photo",
] as const;

const createLogSchema = z.object({
  eventType: z.enum(eventTypes).default("note"),
  occurredAt: z.string().optional(),
  title: z.string().trim().max(140).nullable().optional(),
  body: z.string().trim().max(3000).nullable().optional(),
  metrics: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
  isPublic: z.boolean().default(true),
});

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
    return jsonError("Sinulla ei ole oikeutta lisätä merkintöjä tälle kasville.", 403);
  }

  const contentType = request.headers.get("content-type") ?? "";
  let eventType: LogEventType = "note";
  let occurredAt = new Date();
  let title: string | null = null;
  let body: string | null = null;
  let metrics: PlantLogMetrics | null = null;
  let isPublic = plant.isPublic;
  const files: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const rawType = String(form.get("eventType") ?? "note");
    if (!eventTypes.includes(rawType as LogEventType)) {
      return jsonError("Virheellinen tapahtumatyyppi.", 400);
    }
    eventType = rawType as LogEventType;
    const rawDate = form.get("occurredAt");
    if (rawDate) {
      const d = new Date(String(rawDate));
      if (!Number.isNaN(d.getTime())) occurredAt = d;
    }
    title = form.get("title") ? String(form.get("title")).trim() || null : null;
    body = form.get("body") ? String(form.get("body")).trim() || null : null;
    const rawMetrics = form.get("metrics");
    if (rawMetrics) {
      try {
        metrics = JSON.parse(String(rawMetrics)) as PlantLogMetrics;
      } catch {
        return jsonError("Virheelliset mittaustiedot.", 400);
      }
    }
    if (form.has("isPublic")) {
      isPublic = String(form.get("isPublic")) !== "false";
    }
    for (const entry of form.getAll("photos")) {
      if (entry instanceof File && entry.size > 0) {
        files.push(entry);
      }
    }
  } else {
    let jsonBody: unknown;
    try {
      jsonBody = await request.json();
    } catch {
      return jsonError("Virheellinen pyyntö.", 400);
    }
    const parsed = createLogSchema.safeParse(jsonBody);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Virheelliset tiedot.", 400);
    }
    eventType = parsed.data.eventType;
    if (parsed.data.occurredAt) {
      const d = new Date(parsed.data.occurredAt);
      if (!Number.isNaN(d.getTime())) occurredAt = d;
    }
    title = parsed.data.title ?? null;
    body = parsed.data.body ?? null;
    metrics = parsed.data.metrics ?? null;
    isPublic = parsed.data.isPublic;
  }

  const [createdLog] = await db
    .insert(schema.plantLogs)
    .values({
      plantId: plant.id,
      authorId: auth.user.id,
      eventType,
      occurredAt,
      title,
      body,
      metrics,
      isPublic,
    })
    .returning();

  const savedPhotos = [];
  for (const file of files) {
    try {
      const processed = await processAndSavePhoto(file);
      const [photo] = await db
        .insert(schema.plantPhotos)
        .values({
          plantId: plant.id,
          logId: createdLog.id,
          uploadedBy: auth.user.id,
          filePath: processed.filePath,
          thumbPath: processed.thumbPath,
          width: processed.width,
          height: processed.height,
          sizeBytes: processed.sizeBytes,
          caption: title || null,
          takenAt: processed.takenAt,
          isPublic,
        })
        .returning();
      savedPhotos.push(photo);

      if (!plant.coverPhotoId && savedPhotos.length === 1) {
        await db
          .update(schema.plants)
          .set({ coverPhotoId: photo.id, updatedAt: new Date() })
          .where(eq(schema.plants.id, plant.id));
      }
    } catch (err) {
      return jsonError(
        err instanceof Error ? err.message : "Kuvan tallennus epäonnistui.",
        400
      );
    }
  }

  await db
    .update(schema.plants)
    .set({ updatedAt: new Date() })
    .where(eq(schema.plants.id, plant.id));

  return NextResponse.json(
    { log: createdLog, photos: savedPhotos },
    { status: 201 }
  );
}

export async function DELETE(
  request: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "gardener"]);
  if (auth.error) return auth.error;

  const { slug } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const logId = searchParams.get("logId");
  if (!logId || !isUuid(logId)) {
    return jsonError("Virheellinen lokitunniste.", 400);
  }

  const db = getDb();
  const [plant] = await db
    .select({ id: schema.plants.id })
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);

  if (!plant) return jsonError("Kasvia ei löytynyt.", 404);

  await db
    .delete(schema.plantLogs)
    .where(
      and(
        eq(schema.plantLogs.id, logId),
        eq(schema.plantLogs.plantId, plant.id)
      )
    );

  return NextResponse.json({ ok: true });
}
