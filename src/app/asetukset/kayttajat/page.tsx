import React from "react";
import { redirect } from "next/navigation";
import { asc, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { UsersAdminClient } from "@/components/settings/UsersAdminClient";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/kirjaudu");
  if (user.role !== "admin") redirect("/asetukset");

  const db = getDb();
  const userRows = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      email: schema.users.email,
      displayName: schema.users.displayName,
      role: schema.users.role,
      avatarColor: schema.users.avatarColor,
      isActive: schema.users.isActive,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .orderBy(asc(schema.users.createdAt));

  const inviteRows = await db
    .select({
      id: schema.invites.id,
      role: schema.invites.role,
      note: schema.invites.note,
      expiresAt: schema.invites.expiresAt,
      usedAt: schema.invites.usedAt,
    })
    .from(schema.invites)
    .orderBy(desc(schema.invites.createdAt));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Käyttäjät & kutsut</h1>
          <p className="page-subtitle">
            Lisää perheenjäseniä tai ystäviä hallitusti kutsulinkillä tai suoraan.
          </p>
        </div>
      </div>

      <UsersAdminClient
        currentUserId={user.id}
        users={userRows.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
        invites={inviteRows.map((i) => ({
          ...i,
          expiresAt: i.expiresAt.toISOString(),
          usedAt: i.usedAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
}
