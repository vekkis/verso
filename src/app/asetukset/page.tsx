import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { AccountSettingsClient } from "@/components/settings/AccountSettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/kirjaudu");

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tili & asetukset</h1>
          <p className="page-subtitle">
            Omat käyttäjätiedot, salasana ja pääsy hallintasivuille.
          </p>
        </div>
      </div>
      <AccountSettingsClient user={user} />
    </div>
  );
}
