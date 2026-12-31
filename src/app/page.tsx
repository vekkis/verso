import React from "react";
import Link from "next/link";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { Plus, ShieldCheck } from "lucide-react";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit, hasAnyUsers } from "@/lib/auth/guards";
import { getZoneLatestSnapshot } from "@/lib/telemetry/queries";
import { ZoneLiveBanner } from "@/components/telemetry/ZoneLiveBanner";
import { GardenClient, type GardenPlantItem } from "@/components/garden/GardenClient";
import styles from "@/components/garden/GardenClient.module.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  const isEditor = canEdit(user);

  let needsSetup = false;
  let visibleZones: Array<{
    id: string;
    slug: string;
    name: string;
    zoneType: string;
    isPublic: boolean;
    isPublicTelemetry: boolean;
  }> = [];
  let plantItems: GardenPlantItem[] = [];
  let primaryBanner: {
    zone: { slug: string; name: string };
    telemetry: Awaited<ReturnType<typeof getZoneLatestSnapshot>>;
  } | null = null;

  try {
    needsSetup = !(await hasAnyUsers());
    const db = getDb();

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
      .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

    visibleZones = user ? allZones : allZones.filter((z) => z.isPublic);

    // Show live banner for the primary grow tent (or first zone with public telemetry)
    const tentZone =
      visibleZones.find(
        (z) =>
          z.zoneType === "grow_tent" && (user !== null || z.isPublicTelemetry)
      ) ??
      visibleZones.find((z) => user !== null || z.isPublicTelemetry) ??
      null;

    if (tentZone) {
      const telemetry = await getZoneLatestSnapshot(tentZone.id);
      primaryBanner = {
        zone: { slug: tentZone.slug, name: tentZone.name },
        telemetry,
      };
    }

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
      .orderBy(desc(schema.plants.updatedAt));

    const visiblePlants = user ? rows : rows.filter((r) => r.plant.isPublic);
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

      const visiblePhotos = user ? photos : photos.filter((p) => p.isPublic);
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

    plantItems = visiblePlants.map((r) => ({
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
  } catch {
    // Graceful fallback if DB is unavailable
  }

  return (
    <div>
      {needsSetup && (
        <div className={styles.setupBanner}>
          <div>
            <h2>Tervetuloa Versoon!</h2>
            <p>
              Luo ensimmäinen ylläpitäjätili ottaaksesi kotipuutarhan ja
              kasvatusteltan seurannan käyttöön.
            </p>
          </div>
          <Link href="/asennus" className="btn btn-primary">
            <ShieldCheck size={17} />
            <span>Aloita käyttöönotto</span>
          </Link>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1>Puutarha</h1>
          <p className="page-subtitle">
            {user
              ? `${plantItems.length} kasvia seurannassa`
              : `Julkinen puutarhanäkymä · ${plantItems.length} kasvia`}
          </p>
        </div>
        <div className="page-actions">
          {isEditor && (
            <Link href="/kasvit/uusi" className="btn btn-primary">
              <Plus size={17} />
              <span>Uusi kasvi</span>
            </Link>
          )}
        </div>
      </div>

      {primaryBanner && (
        <ZoneLiveBanner
          zone={primaryBanner.zone}
          telemetry={primaryBanner.telemetry}
        />
      )}

      <GardenClient
        plants={plantItems}
        zones={visibleZones.map((z) => ({ id: z.id, name: z.name }))}
        canEdit={isEditor}
        isAuthenticated={Boolean(user)}
      />
    </div>
  );
}
