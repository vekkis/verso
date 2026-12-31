"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export function SetupForm() {
  const router = useRouter();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Salasanat eivät täsmää.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/setup", {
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
        setError(data.error ?? "Käyttöönotto epäonnistui.");
        setSubmitting(false);
        return;
      }
      showToast("Pääkäyttäjätili luotu — tervetuloa Versoon!", "success");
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
      style={{ maxWidth: 460, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}
      onSubmit={handleSubmit}
    >
      <div style={{ textAlign: "center", marginBottom: 4 }}>
        <img
          src="/icons/icon.svg"
          alt="Verso"
          width={48}
          height={48}
          style={{ borderRadius: 14, marginBottom: 10 }}
        />
        <h1>Verson käyttöönotto</h1>
        <p className="page-subtitle">
          Luo ensimmäinen ylläpitäjätili. Tämän jälkeen sivu lukitaan ja uudet
          käyttäjät lisätään hallinnasta tai kutsulinkillä.
        </p>
      </div>

      <div className="field">
        <label htmlFor="setup-name">Näyttönimi</label>
        <input
          id="setup-name"
          className="input"
          required
          minLength={2}
          placeholder="esim. Matti"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="setup-username">Käyttäjänimi (puutarhasi osoite /nimi)</label>
        <input
          id="setup-username"
          className="input font-mono"
          placeholder="esim. vekkis (valinnainen)"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="setup-email">Sähköpostiosoite</label>
        <input
          id="setup-email"
          type="email"
          className="input"
          required
          autoComplete="email"
          placeholder="nimi@esimerkki.fi"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="setup-password">Salasana (väh. 8 merkkiä)</label>
        <input
          id="setup-password"
          type="password"
          className="input"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="setup-confirm">Vahvista salasana</label>
        <input
          id="setup-confirm"
          type="password"
          className="input"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </div>

      {error && <div className="form-error">{error}</div>}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        <ShieldCheck size={17} />
        <span>{submitting ? "Luodaan tiliä..." : "Luo ylläpitäjätili"}</span>
      </button>
    </form>
  );
}
