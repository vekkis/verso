import React from "react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sha256Hex } from "@/lib/auth/password";
import { InviteRedeemForm } from "@/components/auth/InviteRedeemForm";

export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = getDb();

  const [invite] = await db
    .select()
    .from(schema.invites)
    .where(eq(schema.invites.tokenHash, sha256Hex(token)))
    .limit(1);

  if (!invite || invite.usedAt || invite.expiresAt < new Date()) {
    return (
      <div className="empty-state" style={{ maxWidth: 460, margin: "40px auto" }}>
        <h1>Kutsulinkki ei kelpaa</h1>
        <p>
          {!invite
            ? "Kutsulinkkiä ei löytynyt."
            : invite.usedAt
              ? "Tämä kutsulinkki on jo käytetty."
              : "Tämä kutsulinkki on vanhentunut."}
        </p>
        <Link href="/" className="btn btn-secondary">
          Palaa puutarhaan
        </Link>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: 28 }}>
      <InviteRedeemForm
        token={token}
        role={invite.role}
        note={invite.note}
      />
    </div>
  );
}
