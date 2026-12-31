import React from "react";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/guards";
import { NewPlantForm } from "@/components/plants/NewPlantForm";

export const dynamic = "force-dynamic";

export default async function NewPlantPage({
  searchParams,
}: {
  searchParams: Promise<{ varietyId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !canEdit(user)) {
    redirect("/kirjaudu");
  }

  const sp = await searchParams;
  const db = getDb();

  const varieties = await db
    .select({
      id: schema.varieties.id,
      name: schema.varieties.name,
      scientificName: schema.varieties.scientificName,
      category: schema.varieties.category,
      shuMin: schema.varieties.shuMin,
      shuMax: schema.varieties.shuMax,
      potSizeLiters: schema.varieties.potSizeLiters,
    })
    .from(schema.varieties)
    .orderBy(asc(schema.varieties.name));

  const zones = await db
    .select({
      id: schema.zones.id,
      name: schema.zones.name,
    })
    .from(schema.zones)
    .where(eq(schema.zones.ownerId, user.id))
    .orderBy(asc(schema.zones.sortOrder), asc(schema.zones.name));

  return (
    <NewPlantForm
      varieties={varieties}
      zones={zones}
      initialVarietyId={sp.varietyId ?? null}
    />
  );
}
