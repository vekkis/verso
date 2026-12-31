"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import type { UserRole } from "@/db/schema";
import { ROLE_LABELS } from "@/lib/labels";
import { useToast } from "@/components/ui/ToastProvider";

export function InviteRedeemForm({
  token,
  role,
  note,
}: {
  token: string;
  role: UserRole;
  note: string | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/invites/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          username: username.trim() || undefined,
          email: email.trim(),
          password,
        }),
      });
      const data = (await res.json()) as {
        user?: { username: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Kutsun lunastaminen epäonnistui.");
        setSubmitting(false);
        return;
      }
      showToast("Tili luotu — tervetuloa Versoon!", "success");
      router.push(data.user?.username ? `/${data.user.username}` : "/");
      router.refresh();
    } catch {
      setError("Yhteysvirhe palvelimeen.");
      setSubmitting(false);
    }
  };

  return (
    <form
      className="card card-padded"
      style={{ maxWidth: 440, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}
      onSubmit={handleSubmit}
    >
      <div style={{ textAlign: "center" }}>
        <span className="badge badge-moss" style={{ marginBottom: 8 }}>
          Rooli: {ROLE_LABELS[role]}
        </span>
        <h1>Liity Versoon</h1>
        <p className="page-subtitle">
          {note ? note : "Luo oma käyttäjätilisi tällä kertakäyttöisellä kutsulla."}
        </p>
      </div>

      <div className="field">
        <label htmlFor="inv-name">Näyttönimi</label>
        <input
          id="inv-name"
          className="input"
          required
          minLength={2}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="inv-username">Käyttäjänimi (oman puutarhan osoite /nimi)</label>
        <input
          id="inv-username"
          className="input font-mono"
          placeholder="esim. matti (valinnainen)"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="inv-email">Sähköpostiosoite</label>
        <input
          id="inv-email"
          type="email"
          className="input"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="inv-password">Salasana (väh. 8 merkkiä)</label>
        <input
          id="inv-password"
          type="password"
          className="input"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      {error && <div className="form-error">{error}</div>}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        <UserPlus size={17} />
        <span>{submitting ? "Luodaan tiliä..." : "Luo tili ja kirjaudu"}</span>
      </button>
    </form>
  );
}
