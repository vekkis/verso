"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Link2, Trash2, UserPlus } from "lucide-react";
import type { UserRole } from "@/db/schema";
import { ROLE_LABELS, formatFinnishDateTime } from "@/lib/labels";
import { useToast } from "@/components/ui/ToastProvider";

interface UserRow {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  avatarColor: string;
  isActive: boolean;
  createdAt: string;
}

interface InviteRow {
  id: string;
  role: UserRole;
  note: string | null;
  expiresAt: string;
  usedAt: string | null;
}

export function UsersAdminClient({
  currentUserId,
  users,
  invites,
}: {
  currentUserId: string;
  users: UserRow[];
  invites: InviteRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  // Direct create user
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("gardener");

  // Invite creator
  const [invRole, setInvRole] = useState<UserRole>("gardener");
  const [invNote, setInvNote] = useState("");
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error ?? "Käyttäjän luonti epäonnistui.", "error");
    } else {
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      showToast("Käyttäjä lisätty!", "success");
      router.refresh();
    }
  };

  const updateUser = async (
    id: string,
    patch: { role?: UserRole; isActive?: boolean }
  ) => {
    const res = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error ?? "Päivitys epäonnistui.", "error");
    } else {
      showToast("Käyttäjätiedot päivitetty!", "success");
      router.refresh();
    }
  };

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: invRole,
        note: invNote.trim() || undefined,
        expiresInDays: 7,
      }),
    });
    const data = (await res.json()) as { inviteUrl?: string; error?: string };
    if (!res.ok || !data.inviteUrl) {
      showToast(data.error ?? "Kutsun luonti epäonnistui.", "error");
    } else {
      setGeneratedUrl(data.inviteUrl);
      setInvNote("");
      showToast("Kutsulinkki luotu — kopioi se talteen!", "success");
      router.refresh();
    }
  };

  const revokeInvite = async (id: string) => {
    const res = await fetch(`/api/invites?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Kutsu poistettu.", "info");
      router.refresh();
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Kopioitu leikepöydälle!", "success");
    } catch {
      showToast("Kopiointi epäonnistui.", "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <Link
        href="/asetukset"
        className="muted"
        style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.88rem" }}
      >
        <ArrowLeft size={14} /> Takaisin asetuksiin
      </Link>

      {/* Current users */}
      <section className="card card-padded">
        <h2 style={{ marginBottom: 14 }}>Käyttäjät ({users.length})</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {users.map((u) => (
            <div
              key={u.id}
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "12px 14px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
                background: "var(--bg)",
                opacity: u.isActive ? 1 : 0.6,
              }}
            >
              <div>
                <strong>
                  {u.displayName} {u.id === currentUserId ? "(sinä)" : ""}
                </strong>
                <div className="field-hint">
                  <Link
                    href={`/${u.username}`}
                    className="font-mono"
                    style={{ color: "var(--primary)", textDecoration: "underline" }}
                  >
                    /{u.username}
                  </Link>{" "}
                  · {u.email}
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <select
                  className="select"
                  style={{ width: "auto", minHeight: 34 }}
                  value={u.role}
                  aria-label={`Rooli käyttäjälle ${u.displayName}`}
                  onChange={(e) =>
                    updateUser(u.id, { role: e.target.value as UserRole })
                  }
                >
                  <option value="admin">Ylläpitäjä</option>
                  <option value="gardener">Puutarhuri</option>
                  <option value="viewer">Katsoja</option>
                </select>
                {u.id !== currentUserId && (
                  <button
                    type="button"
                    className={`btn btn-sm ${u.isActive ? "btn-danger" : "btn-secondary"}`}
                    onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                  >
                    {u.isActive ? "Poista käytöstä" : "Aktivoi"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Invite generator */}
      <section className="card card-padded">
        <h2 style={{ marginBottom: 6, display: "flex", alignItems: "center", gap: 8 }}>
          <Link2 size={18} /> Luo kertakäyttöinen kutsulinkki
        </h2>
        <p className="field-hint" style={{ margin: "0 0 14px" }}>
          Linkki on voimassa 7 päivää. Vapaa julkinen rekisteröityminen on estetty.
        </p>
        <form onSubmit={createInvite} className="form-grid" style={{ alignItems: "end" }}>
          <div className="field">
            <label htmlFor="inv-r">Rooli</label>
            <select
              id="inv-r"
              className="select"
              value={invRole}
              onChange={(e) => setInvRole(e.target.value as UserRole)}
            >
              <option value="gardener">Puutarhuri (voi muokata kasveja)</option>
              <option value="viewer">Katsoja (vain luku)</option>
              <option value="admin">Ylläpitäjä</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="inv-note">Muistiinpano (valinnainen)</label>
            <input
              id="inv-note"
              className="input"
              placeholder="esim. Kutsulinkki puolisolle"
              value={invNote}
              onChange={(e) => setInvNote(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary">
              Luo kutsulinkki
            </button>
          </div>
        </form>

        {generatedUrl && (
          <div
            className="form-success"
            style={{
              marginTop: 14,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span className="font-mono" style={{ fontSize: "0.82rem", wordBreak: "break-all" }}>
              {generatedUrl}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => copyText(generatedUrl)}
            >
              <Copy size={14} /> Kopioi
            </button>
          </div>
        )}

        {invites.length > 0 && (
          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 6 }}>
            {invites.map((inv) => (
              <div
                key={inv.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.84rem",
                  padding: "8px 10px",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div>
                  <span className="badge">{ROLE_LABELS[inv.role]}</span>{" "}
                  {inv.note || "Kutsulinkki"} ·{" "}
                  <span className="muted">
                    {inv.usedAt
                      ? `Käytetty ${formatFinnishDateTime(inv.usedAt)}`
                      : `Voimassa ${formatFinnishDateTime(inv.expiresAt)} asti`}
                  </span>
                </div>
                {!inv.usedAt && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => revokeInvite(inv.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Direct create user */}
      <form className="card card-padded" onSubmit={createUser}>
        <h2 style={{ marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
          <UserPlus size={18} /> Lisää käyttäjä suoraan
        </h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="cu-name">Nimi *</label>
            <input
              id="cu-name"
              className="input"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="cu-email">Sähköposti *</label>
            <input
              id="cu-email"
              type="email"
              className="input"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="cu-pw">Salasana (väh. 8 merkkiä) *</label>
            <input
              id="cu-pw"
              type="password"
              className="input"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="cu-role">Rooli</label>
            <select
              id="cu-role"
              className="select"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
            >
              <option value="gardener">Puutarhuri</option>
              <option value="viewer">Katsoja</option>
              <option value="admin">Ylläpitäjä</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <button type="submit" className="btn btn-primary">
            Luo käyttäjä
          </button>
        </div>
      </form>
    </div>
  );
}
