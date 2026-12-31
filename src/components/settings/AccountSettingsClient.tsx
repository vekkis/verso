"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cpu, LogOut, Users } from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/labels";
import { useToast } from "@/components/ui/ToastProvider";

const COLORS = ["#1F4E3D", "#3B7A57", "#C84B31", "#C68B2C", "#2F5E6B"];

export function AccountSettingsClient({ user }: { user: SessionUser }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarColor, setAvatarColor] = useState(user.avatarColor);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: displayName.trim(), avatarColor }),
      });
      if (res.ok) {
        showToast("Profiili päivitetty!", "success");
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        showToast(data.error ?? "Tallennus epäonnistui.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Salasanan vaihto epäonnistui.", "error");
      } else {
        setCurrentPassword("");
        setNewPassword("");
        showToast("Salasana vaihdettu!", "success");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 680 }}>
      {user.role === "admin" && (
        <div className="card card-padded" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Link href="/asetukset/kayttajat" className="btn btn-secondary">
            <Users size={16} /> Hallitse käyttäjiä & kutsuja
          </Link>
          <Link href="/asetukset/laitteet" className="btn btn-secondary">
            <Cpu size={16} /> Hallitse IoT-laitteita & API-avaimia
          </Link>
        </div>
      )}

      <form className="card card-padded" onSubmit={handleProfileSave}>
        <h2 style={{ marginBottom: 14 }}>Oma profiili</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="prof-name">Näyttönimi</label>
            <input
              id="prof-name"
              className="input"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Sähköposti / rooli</label>
            <div className="input" style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg)" }}>
              <span style={{ fontSize: "0.9rem" }}>{user.email}</span>
              <span className="badge badge-primary" style={{ marginLeft: "auto" }}>
                {ROLE_LABELS[user.role]}
              </span>
            </div>
          </div>
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <label>Profiiliväri</label>
          <div style={{ display: "flex", gap: 10 }}>
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Väri ${c}`}
                onClick={() => setAvatarColor(c)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: c,
                  border:
                    avatarColor === c ? "3px solid var(--ink)" : "2px solid transparent",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            Tallenna profiili
          </button>
        </div>
      </form>

      <form className="card card-padded" onSubmit={handlePasswordChange}>
        <h2 style={{ marginBottom: 14 }}>Vaihda salasana</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="pw-current">Nykyinen salasana</label>
            <input
              id="pw-current"
              type="password"
              className="input"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pw-new">Uusi salasana (väh. 8 merkkiä)</label>
            <input
              id="pw-new"
              type="password"
              className="input"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <button type="submit" className="btn btn-secondary" disabled={saving}>
            Päivitä salasana
          </button>
        </div>
      </form>

      <div>
        <button type="button" className="btn btn-danger" onClick={handleLogout}>
          <LogOut size={16} /> Kirjaudu ulos
        </button>
      </div>
    </div>
  );
}
