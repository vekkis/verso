import React from "react";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/guards";
import { PlantDetailClient } from "@/components/plants/PlantDetailClient";

export const dynamic = "force-dynamic";

export default async function PlantDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getSessionUser();
  const db = getDb();

  const [plant] = await db
    .select()
    .from(schema.plants)
    .where(eq(schema.plants.slug, slug))
    .limit(1);

  if (!plant || (!user && !plant.isPublic)) {
    notFound();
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

  const allZones = canEdit(user)
    ? await db
        .select({ id: schema.zones.id, name: schema.zones.name })
        .from(schema.zones)
        .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name))
    : [];

  const logRows = await db
    .select({
      log: schema.plantLogs,
      authorName: schema.users.displayName,
    })
    .from(schema.plantLogs)
    .leftJoin(schema.users, eq(schema.plantLogs.authorId, schema.users.id))
    .where(eq(schema.plantLogs.plantId, plant.id))
    .orderBy(desc(schema.plantLogs.occurredAt), desc(schema.plantLogs.createdAt));

  const logs = (user ? logRows : logRows.filter((r) => r.log.isPublic)).map(
    (r) => ({
      id: r.log.id,
      eventType: r.log.eventType,
      occurredAt: r.log.occurredAt.toISOString(),
      title: r.log.title,
      body: r.log.body,
      metrics: r.log.metrics,
      isPublic: r.log.isPublic,
      authorName: r.authorName,
    })
  );

  const photoRows = await db
    .select()
    .from(schema.plantPhotos)
    .where(eq(schema.plantPhotos.plantId, plant.id))
    .orderBy(desc(schema.plantPhotos.takenAt));

  const photos = (user ? photoRows : photoRows.filter((p) => p.isPublic)).map(
    (p) => ({
      id: p.id,
      filePath: p.filePath,
      thumbPath: p.thumbPath,
      caption: p.caption,
      takenAt: p.takenAt.toISOString(),
      isPublic: p.isPublic,
    })
  );

  const canSeeTelemetry = Boolean(
    zone && (user !== null || (zone.isPublic && zone.isPublicTelemetry))
  );

  return (
    <PlantDetailClient
      plant={{
        id: plant.id,
        slug: plant.slug,
        name: plant.name,
        seasonYear: plant.seasonYear,
        status: plant.status,
        plantedAt: plant.plantedAt?.toISOString() ?? null,
        germinatedAt: plant.germinatedAt?.toISOString() ?? null,
        seedSource: plant.seedSource,
        substrate: plant.substrate,
        potSizeLiters: plant.potSizeLiters,
        fertilizerPlan: plant.fertilizerPlan,
        coverPhotoId: plant.coverPhotoId,
        notes: plant.notes,
        isPublic: plant.isPublic,
        zone: zone
          ? {
              id: zone.id,
              slug: zone.slug,
              name: zone.name,
              isPublicTelemetry: zone.isPublicTelemetry,
            }
          : null,
        variety,
      }}
      logs={logs}
      photos={photos}
      allZones={allZones}
      canEdit={canEdit(user)}
      canSeeTelemetry={canSeeTelemetry}
      isAuthenticated={Boolean(user)}
    />
  );
}
