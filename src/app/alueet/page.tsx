import React from "react";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/guards";
import { getZoneLatestSnapshot } from "@/lib/telemetry/queries";
import {
  ZonesOverviewClient,
  type ZoneOverviewItem,
} from "@/components/zones/ZonesOverviewClient";

export const dynamic = "force-dynamic";

export default async function ZonesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/kirjaudu");

  const db = getDb();

  const userZones = await db
    .select()
    .from(schema.zones)
    .where(eq(schema.zones.ownerId, user.id))
    .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

  const plants = await db
    .select({
      zoneId: schema.plants.zoneId,
    })
    .from(schema.plants)
    .where(eq(schema.plants.ownerId, user.id));

  const countMap = new Map<string, number>();
  for (const p of plants) {
    if (!p.zoneId) continue;
    countMap.set(p.zoneId, (countMap.get(p.zoneId) ?? 0) + 1);
  }

  const items: ZoneOverviewItem[] = await Promise.all(
    userZones.map(async (z) => ({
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
      telemetry: await getZoneLatestSnapshot(z.id),
    }))
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Kasvatusalueet &amp; anturit</h1>
          <p className="page-subtitle">
            Omien kasvatusalueidesi olosuhteet, käppyrät ja tavoitearvot.
          </p>
        </div>
      </div>

      <ZonesOverviewClient
        zones={items}
        isAdmin={canEdit(user)}
        isAuthenticated={true}
      />
    </div>
  );
}
