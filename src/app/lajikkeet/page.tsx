import React from "react";
import { asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/guards";
import { VarietiesClient } from "@/components/varieties/VarietiesClient";

export const dynamic = "force-dynamic";

export default async function VarietiesPage() {
  const user = await getSessionUser();
  const db = getDb();

  const rows = await db
    .select()
    .from(schema.varieties)
    .orderBy(asc(schema.varieties.name));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Lajikekirjasto</h1>
          <p className="page-subtitle">
            Kotipuutarhan lajikkeet suomeksi + maksuton haku Wikipediasta,
            Wikidatasta ja GBIF:stä ilman API-avaimia.
          </p>
        </div>
      </div>

      <VarietiesClient initialVarieties={rows} canEdit={canEdit(user)} />
    </div>
  );
}
