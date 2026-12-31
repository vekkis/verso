"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Globe, Plus, Search, Sprout } from "lucide-react";
import type { VarietyCategory } from "@/db/schema";
import type { ExternalVarietyCandidate } from "@/lib/varieties/external-lookup";
import { CATEGORY_LABELS } from "@/lib/labels";
import { ScovilleMeter } from "@/components/ui/ScovilleMeter";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./VarietiesClient.module.css";

export interface VarietyCardItem {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  scientificName: string | null;
  category: VarietyCategory;
  summary: string | null;
  shuMin: number | null;
  shuMax: number | null;
  germinationDaysMin: number | null;
  germinationDaysMax: number | null;
  germinationTempMinC: number | null;
  germinationTempMaxC: number | null;
  daysToHarvestMin: number | null;
  daysToHarvestMax: number | null;
  potSizeLiters: number | null;
  sourceUrl: string | null;
}

interface VarietiesClientProps {
  initialVarieties: VarietyCardItem[];
  canEdit: boolean;
}

export function VarietiesClient({
  initialVarieties,
  canEdit,
}: VarietiesClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [varieties, setVarieties] = useState(initialVarieties);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [searching, setSearching] = useState(false);
  const [externalResult, setExternalResult] =
    useState<ExternalVarietyCandidate | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual form
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<VarietyCategory>("chili");
  const [newSci, setNewSci] = useState("");
  const [newShuMin, setNewShuMin] = useState("");
  const [newShuMax, setNewShuMax] = useState("");
  const [newPot, setNewPot] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return varieties.filter((v) => {
      if (category !== "all" && v.category !== category) return false;
      if (!q) return true;
      const hay = [
        v.name,
        v.scientificName ?? "",
        v.summary ?? "",
        ...(v.aliases ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [varieties, query, category]);

  const handleExternalSearch = async () => {
    if (query.trim().length < 2) {
      setLookupError("Kirjoita hakusanaan vähintään 2 merkkiä.");
      return;
    }
    setSearching(true);
    setLookupError(null);
    setExternalResult(null);
    try {
      const res = await fetch(
        `/api/varieties/lookup?q=${encodeURIComponent(query.trim())}&external=true`
      );
      const data = (await res.json()) as {
        external?: ExternalVarietyCandidate | null;
        error?: string;
      };
      if (!res.ok) {
        setLookupError(data.error ?? "Haku epäonnistui.");
      } else if (!data.external) {
        setLookupError("Avoimista lähteistä ei löytynyt osumaa tällä nimellä.");
      } else {
        setExternalResult(data.external);
      }
    } catch {
      setLookupError("Yhteysvirhe haettaessa Wikipedia/Wikidata/GBIF-tietoja.");
    } finally {
      setSearching(false);
    }
  };

  const handleSaveExternal = async () => {
    if (!externalResult) return;
    setSaving(true);
    try {
      const res = await fetch("/api/varieties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(externalResult),
      });
      const data = (await res.json()) as {
        variety?: VarietyCardItem;
        error?: string;
      };
      if (!res.ok || !data.variety) {
        showToast(data.error ?? "Tallennus epäonnistui.", "error");
      } else {
        setVarieties((prev) => [data.variety!, ...prev]);
        setExternalResult(null);
        showToast(`${data.variety.name} lisätty kirjastoon!`, "success");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/varieties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          scientificName: newSci.trim() || null,
          shuMin: newShuMin ? Number(newShuMin) : null,
          shuMax: newShuMax ? Number(newShuMax) : null,
          potSizeLiters: newPot ? Number(newPot) : null,
          summary: newSummary.trim() || null,
          source: "manual",
        }),
      });
      const data = (await res.json()) as {
        variety?: VarietyCardItem;
        error?: string;
      };
      if (!res.ok || !data.variety) {
        showToast(data.error ?? "Tallennus epäonnistui.", "error");
      } else {
        setVarieties((prev) => [data.variety!, ...prev]);
        setShowAddForm(false);
        setNewName("");
        setNewSci("");
        setNewShuMin("");
        setNewShuMax("");
        setNewPot("");
        setNewSummary("");
        showToast("Lajike lisätty kirjastoon!", "success");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className={styles.toolbar}>
        <div style={{ flex: 1, minWidth: 220, position: "relative" }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ink-muted)",
            }}
          />
          <input
            type="search"
            className="input"
            placeholder="Hae lajiketta (esim. Fatalii, Lemon Drop, Sungold)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 38 }}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleExternalSearch}
          disabled={searching}
        >
          <Globe size={16} />
          <span>{searching ? "Haetaan..." : "Hae verkosta (ilmainen)"}</span>
        </button>
        {canEdit && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddForm((v) => !v)}
          >
            <Plus size={16} />
            <span>Lisää käsin</span>
          </button>
        )}
      </div>

      {lookupError && (
        <div className="form-error" style={{ marginBottom: 16 }}>
          {lookupError}
        </div>
      )}

      {externalResult && (
        <div
          className="card card-padded"
          style={{ marginBottom: 20, background: "var(--surface-elevated)" }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
            <div>
              <span className="badge badge-moss" style={{ marginBottom: 6 }}>
                {externalResult.sourcesUsed.join(" · ")}
              </span>
              <h2>{externalResult.name}</h2>
              {externalResult.scientificName && (
                <p className={styles.sci} style={{ margin: "2px 0" }}>
                  {externalResult.scientificName}
                </p>
              )}
            </div>
            {externalResult.sourceUrl && (
              <a
                href={externalResult.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
              >
                <ExternalLink size={14} /> Lähde
              </a>
            )}
          </div>
          {externalResult.summary && (
            <p className={styles.summary} style={{ marginTop: 10 }}>
              {externalResult.summary}
            </p>
          )}
          <div className={styles.specs} style={{ marginTop: 12 }}>
            <span className="badge">{CATEGORY_LABELS[externalResult.category]}</span>
            <span className="badge">
              Idätys {externalResult.germinationDaysMin}–
              {externalResult.germinationDaysMax} pv ({externalResult.germinationTempMinC}–
              {externalResult.germinationTempMaxC} °C)
            </span>
            <span className="badge">Ruukku ~{externalResult.potSizeLiters} L</span>
          </div>
          {canEdit && (
            <div style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveExternal}
                disabled={saving}
              >
                {saving ? "Tallennetaan..." : "Tallenna lajikekirjastoon"}
              </button>
            </div>
          )}
        </div>
      )}

      {showAddForm && canEdit && (
        <form
          className="card card-padded"
          style={{ marginBottom: 20 }}
          onSubmit={handleManualSubmit}
        >
          <h2 style={{ marginBottom: 14 }}>Lisää uusi lajike</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="v-name">Nimi *</label>
              <input
                id="v-name"
                className="input"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="v-cat">Kategoria</label>
              <select
                id="v-cat"
                className="select"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as VarietyCategory)}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="v-sci">Tieteellinen nimi</label>
              <input
                id="v-sci"
                className="input"
                placeholder="esim. Capsicum chinense"
                value={newSci}
                onChange={(e) => setNewSci(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="v-pot">Ruukun koko (L)</label>
              <input
                id="v-pot"
                type="number"
                step={0.5}
                className="input"
                value={newPot}
                onChange={(e) => setNewPot(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="v-shumin">Scoville min (SHU)</label>
              <input
                id="v-shumin"
                type="number"
                className="input"
                value={newShuMin}
                onChange={(e) => setNewShuMin(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="v-shumax">Scoville max (SHU)</label>
              <input
                id="v-shumax"
                type="number"
                className="input"
                value={newShuMax}
                onChange={(e) => setNewShuMax(e.target.value)}
              />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="v-summary">Kuvaus</label>
            <textarea
              id="v-summary"
              className="textarea"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              Tallenna lajike
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAddForm(false)}
            >
              Peruuta
            </button>
          </div>
        </form>
      )}

      <div className={styles.categories}>
        <button
          type="button"
          className={`${styles.catBtn} ${category === "all" ? styles.catBtnActive : ""}`}
          onClick={() => setCategory("all")}
        >
          Kaikki ({varieties.length})
        </button>
        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
          <button
            key={k}
            type="button"
            className={`${styles.catBtn} ${category === k ? styles.catBtnActive : ""}`}
            onClick={() => setCategory(k)}
          >
            {v}
          </button>
        ))}
      </div>

      <div className={styles.grid}>
        {filtered.map((v) => (
          <article key={v.id} className={styles.card}>
            <div className={styles.cardTop}>
              <div>
                <div className={styles.name}>{v.name}</div>
                {v.scientificName && (
                  <div className={styles.sci}>{v.scientificName}</div>
                )}
              </div>
              <span className="badge">{CATEGORY_LABELS[v.category]}</span>
            </div>

            {v.summary && <p className={styles.summary}>{v.summary}</p>}

            <div className={styles.specs}>
              {(v.shuMin != null || v.shuMax != null) && (
                <ScovilleMeter shuMin={v.shuMin} shuMax={v.shuMax} compact />
              )}
              {v.germinationDaysMin != null && v.germinationDaysMax != null && (
                <span className="badge">
                  Itäminen {v.germinationDaysMin}–{v.germinationDaysMax} pv
                </span>
              )}
              {v.daysToHarvestMin != null && v.daysToHarvestMax != null && (
                <span className="badge">
                  Sato {v.daysToHarvestMin}–{v.daysToHarvestMax} pv
                </span>
              )}
              {v.potSizeLiters != null && (
                <span className="badge">{v.potSizeLiters} L</span>
              )}
            </div>

            <div className={styles.cardFooter}>
              {v.sourceUrl ? (
                <a
                  href={v.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="field-hint"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <ExternalLink size={12} /> Lisätiedot
                </a>
              ) : (
                <span />
              )}
              {canEdit && (
                <Link
                  href={`/kasvit/uusi?varietyId=${v.id}`}
                  className="btn btn-secondary btn-sm"
                >
                  <Sprout size={14} /> Kasvata
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
