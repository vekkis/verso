"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export function LoginForm({ needsSetup }: { needsSetup: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as {
        user?: { username: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Kirjautuminen epäonnistui.");
        setSubmitting(false);
        return;
      }
      showToast("Tervetuloa takaisin!", "success");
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
      style={{ maxWidth: 420, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}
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
        <h1>Kirjaudu Versoon</h1>
        <p className="page-subtitle">
          Kirjaudu sisään kirjataksesi hoitoja, kuvia ja hallitaksesi antureita.
        </p>
      </div>

      {needsSetup && (
        <div className="form-success">
          Sovelluksessa ei ole vielä käyttäjiä.{" "}
          <Link href="/asennus" style={{ fontWeight: 700, textDecoration: "underline" }}>
            Suorita ensikäyttöönotto →
          </Link>
        </div>
      )}

      <div className="field">
        <label htmlFor="login-email">Sähköpostiosoite</label>
        <input
          id="login-email"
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
        <label htmlFor="login-password">Salasana</label>
        <input
          id="login-password"
          type="password"
          className="input"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      {error && <div className="form-error">{error}</div>}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        <LogIn size={17} />
        <span>{submitting ? "Kirjaudutaan..." : "Kirjaudu sisään"}</span>
      </button>

      <div style={{ textAlign: "center", fontSize: "0.86rem" }}>
        <Link href="/" className="muted" style={{ textDecoration: "underline" }}>
          Jatka julkiseen puutarhanäkymään
        </Link>
      </div>
    </form>
  );
}
