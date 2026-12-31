import React from "react";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/guards";
import { getZoneLatestSnapshot } from "@/lib/telemetry/queries";
import {
  ZonesOverviewClient,
  type ZoneOverviewItem,
} from "@/components/zones/ZonesOverviewClient";

export const dynamic = "force-dynamic";

export default async function ZonesPage() {
  const user = await getSessionUser();
  const db = getDb();

  const allZones = await db
    .select()
    .from(schema.zones)
    .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

  const visibleZones = user ? allZones : allZones.filter((z) => z.isPublic);

  const plants = await db
    .select({
      zoneId: schema.plants.zoneId,
      isPublic: schema.plants.isPublic,
    })
    .from(schema.plants);

  const countMap = new Map<string, number>();
  for (const p of plants) {
    if (!p.zoneId) continue;
    if (!user && !p.isPublic) continue;
    countMap.set(p.zoneId, (countMap.get(p.zoneId) ?? 0) + 1);
  }

  const items: ZoneOverviewItem[] = await Promise.all(
    visibleZones.map(async (z) => {
      const telemetry =
        user !== null || z.isPublicTelemetry
          ? await getZoneLatestSnapshot(z.id)
          : null;
      return {
        id: z.id,
        slug: z.slug,
        name: z.name,
        zoneType: z.zoneType,
        description: z.description,
        dimensionsCm: z.dimensionsCm,
        lightingSpec: z.lightingSpec,
        isPublic: z.isPublic,
        isPublicTelemetry: z.isPublicTelemetry,
        plantCount: countMap.get(z.id) ?? 0,
        telemetry,
      };
    })
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Kasvatusalueet & anturit</h1>
          <p className="page-subtitle">
            Kasvatusteltan, kasvihuoneen ja muiden alueiden olosuhteet, käppyrät
            ja tavoitearvot.
          </p>
        </div>
      </div>

      <ZonesOverviewClient
        zones={items}
        isAdmin={isAdmin(user)}
        isAuthenticated={Boolean(user)}
      />
    </div>
  );
}
