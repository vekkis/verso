import React from "react";
import { notFound } from "next/navigation";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/guards";
import { getZoneLatestSnapshot } from "@/lib/telemetry/queries";
import { ZoneLiveBanner } from "@/components/telemetry/ZoneLiveBanner";
import { ProfileHeader } from "@/components/garden/ProfileHeader";
import {
  GardenClient,
  type GardenPlantItem,
} from "@/components/garden/GardenClient";

export const dynamic = "force-dynamic";

export default async function UserGardenPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const cleanHandle = decodeURIComponent(username).trim().toLowerCase();

  const db = getDb();
  const [owner] = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      displayName: schema.users.displayName,
      gardenTitle: schema.users.gardenTitle,
      bio: schema.users.bio,
      avatarColor: schema.users.avatarColor,
      isPublicProfile: schema.users.isPublicProfile,
      isActive: schema.users.isActive,
    })
    .from(schema.users)
    .where(sql`lower(${schema.users.username}) = ${cleanHandle}`)
    .limit(1);

  if (!owner || !owner.isActive) {
    notFound();
  }

  const sessionUser = await getSessionUser();
  const isOwner = sessionUser?.id === owner.id;
  const isOwnerOrAdmin = isOwner || sessionUser?.role === "admin";
  const canEditThisGarden = Boolean(isOwnerOrAdmin && canEdit(sessionUser));

  if (!owner.isPublicProfile && !isOwnerOrAdmin) {
    notFound();
  }

  const allZones = await db
    .select({
      id: schema.zones.id,
      slug: schema.zones.slug,
      name: schema.zones.name,
      zoneType: schema.zones.zoneType,
      isPublic: schema.zones.isPublic,
      isPublicTelemetry: schema.zones.isPublicTelemetry,
    })
    .from(schema.zones)
    .where(eq(schema.zones.ownerId, owner.id))
    .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

  const visibleZones = isOwnerOrAdmin
    ? allZones
    : allZones.filter((z) => z.isPublic);

  const tentZone =
    visibleZones.find(
      (z) => z.zoneType === "grow_tent" && (isOwnerOrAdmin || z.isPublicTelemetry)
    ) ??
    visibleZones.find((z) => isOwnerOrAdmin || z.isPublicTelemetry) ??
    null;

  const primaryBanner = tentZone
    ? {
        zone: { slug: tentZone.slug, name: tentZone.name },
        telemetry: await getZoneLatestSnapshot(tentZone.id),
      }
    : null;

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
      },
    })
    .from(schema.plants)
    .leftJoin(
      schema.varieties,
      eq(schema.plants.varietyId, schema.varieties.id)
    )
    .leftJoin(schema.zones, eq(schema.plants.zoneId, schema.zones.id))
    .where(eq(schema.plants.ownerId, owner.id))
    .orderBy(desc(schema.plants.updatedAt));

  const visiblePlants = isOwnerOrAdmin
    ? rows
    : rows.filter((r) => r.plant.isPublic);
  const plantIds = visiblePlants.map((r) => r.plant.id);

  const coverMap = new Map<string, string>();
  if (plantIds.length > 0) {
    const photos = await db
      .select({
        id: schema.plantPhotos.id,
        plantId: schema.plantPhotos.plantId,
        thumbPath: schema.plantPhotos.thumbPath,
        isPublic: schema.plantPhotos.isPublic,
      })
      .from(schema.plantPhotos)
      .where(inArray(schema.plantPhotos.plantId, plantIds))
      .orderBy(desc(schema.plantPhotos.takenAt));

    const visiblePhotos = isOwnerOrAdmin
      ? photos
      : photos.filter((p) => p.isPublic);
    const byId = new Map(visiblePhotos.map((p) => [p.id, p]));
    for (const r of visiblePlants) {
      if (r.plant.coverPhotoId && byId.has(r.plant.coverPhotoId)) {
        coverMap.set(r.plant.id, byId.get(r.plant.coverPhotoId)!.thumbPath);
      } else {
        const latest = visiblePhotos.find((p) => p.plantId === r.plant.id);
        if (latest) coverMap.set(r.plant.id, latest.thumbPath);
      }
    }
  }

  const plantItems: GardenPlantItem[] = visiblePlants.map((r) => ({
    id: r.plant.id,
    slug: r.plant.slug,
    name: r.plant.name,
    seasonYear: r.plant.seasonYear,
    status: r.plant.status,
    plantedAt: r.plant.plantedAt?.toISOString() ?? null,
    germinatedAt: r.plant.germinatedAt?.toISOString() ?? null,
    isPublic: r.plant.isPublic,
    zone: r.zone?.id ? r.zone : null,
    variety: r.variety?.id ? r.variety : null,
    coverThumbPath: coverMap.get(r.plant.id) ?? null,
  }));

  return (
    <div>
      <ProfileHeader
        username={owner.username}
        displayName={owner.displayName}
        gardenTitle={owner.gardenTitle}
        bio={owner.bio}
        avatarColor={owner.avatarColor}
        isPublicProfile={owner.isPublicProfile}
        plantCount={plantItems.length}
        isOwner={isOwner}
        canEdit={canEditThisGarden}
      />

      {primaryBanner && (
        <ZoneLiveBanner
          zone={primaryBanner.zone}
          telemetry={primaryBanner.telemetry}
        />
      )}

      <GardenClient
        plants={plantItems}
        zones={visibleZones.map((z) => ({ id: z.id, name: z.name }))}
        canEdit={canEditThisGarden}
        isAuthenticated={isOwnerOrAdmin}
      />
    </div>
  );
}
