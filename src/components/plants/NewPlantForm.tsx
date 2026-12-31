"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Search, Check, ArrowLeft } from "lucide-react";
import type { PlantStatus } from "@/db/schema";
import type { ExternalVarietyCandidate } from "@/lib/varieties/external-lookup";
import { CATEGORY_LABELS, STATUS_LABELS, formatScoville } from "@/lib/labels";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./NewPlantForm.module.css";

interface LocalVariety {
  id: string;
  name: string;
  scientificName: string | null;
  category: string;
  shuMin: number | null;
  shuMax: number | null;
  potSizeLiters: number | null;
}

interface NewPlantFormProps {
  varieties: LocalVariety[];
  zones: Array<{ id: string; name: string }>;
  initialVarietyId?: string | null;
}

export function NewPlantForm({
  varieties: initialVarieties,
  zones,
  initialVarietyId,
}: NewPlantFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [varieties, setVarieties] = useState(initialVarieties);
  const [searchQ, setSearchQ] = useState("");
  const [searchingExternal, setSearchingExternal] = useState(false);
  const [externalCandidate, setExternalCandidate] =
    useState<ExternalVarietyCandidate | null>(null);
  const [savingVariety, setSavingVariety] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const preselected = initialVarietyId
    ? initialVarieties.find((v) => v.id === initialVarietyId) ?? null
    : null;

  const [selectedVariety, setSelectedVariety] = useState<LocalVariety | null>(
    preselected
  );
  const [name, setName] = useState(preselected ? `${preselected.name} #1` : "");
  const [seasonYear, setSeasonYear] = useState(new Date().getFullYear());
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const [status, setStatus] = useState<PlantStatus>("germinating");
  const [plantedAt, setPlantedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [seedSource, setSeedSource] = useState("");
  const [substrate, setSubstrate] = useState("");
  const [potSizeLiters, setPotSizeLiters] = useState(
    preselected?.potSizeLiters ? String(preselected.potSizeLiters) : ""
  );
  const [fertilizerPlan, setFertilizerPlan] = useState("");
  const [notes, setNotes] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedVariety && !potSizeLiters && selectedVariety.potSizeLiters) {
      setPotSizeLiters(String(selectedVariety.potSizeLiters));
    }
  }, [selectedVariety, potSizeLiters]);

  const localMatches = varieties
    .filter((v) => {
      const q = searchQ.trim().toLowerCase();
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        (v.scientificName ?? "").toLowerCase().includes(q)
      );
    })
    .slice(0, 8);

  const chooseVariety = (v: LocalVariety) => {
    setSelectedVariety(v);
    if (!name.trim()) {
      setName(`${v.name} #1`);
    }
    if (v.potSizeLiters) {
      setPotSizeLiters(String(v.potSizeLiters));
    }
  };

  const handleExternalLookup = async () => {
    const q = searchQ.trim();
    if (q.length < 2) {
      setLookupError("Kirjoita vähintään 2 merkkiä lajikkeen nimeä.");
      return;
    }
    setSearchingExternal(true);
    setLookupError(null);
    setExternalCandidate(null);
    try {
      const res = await fetch(
        `/api/varieties/lookup?q=${encodeURIComponent(q)}&external=true`
      );
      const data = (await res.json()) as {
        external?: ExternalVarietyCandidate | null;
        error?: string;
      };
      if (!res.ok) {
        setLookupError(data.error ?? "Haku epäonnistui.");
      } else if (!data.external) {
        setLookupError(
          "Avoimista lähteistä ei löytynyt osumaa. Voit silti luoda kasvin suoraan omalla nimellä tai lisätä lajikkeen kirjastoon."
        );
      } else {
        setExternalCandidate(data.external);
      }
    } catch {
      setLookupError("Verkkoyhteys Wikipedia/Wikidata/GBIF-hakuihin epäonnistui.");
    } finally {
      setSearchingExternal(false);
    }
  };

  const saveExternalAndSelect = async () => {
    if (!externalCandidate) return;
    setSavingVariety(true);
    setLookupError(null);
    try {
      const res = await fetch("/api/varieties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(externalCandidate),
      });
      const data = (await res.json()) as {
        variety?: LocalVariety;
        error?: string;
      };
      if (!res.ok || !data.variety) {
        setLookupError(data.error ?? "Lajikkeen tallennus epäonnistui.");
      } else {
        setVarieties((prev) => [data.variety!, ...prev]);
        chooseVariety(data.variety);
        setExternalCandidate(null);
        showToast(`${data.variety.name} tallennettu lajikekirjastoon!`, "success");
      }
    } catch {
      setLookupError("Tallennus epäonnistui.");
    } finally {
      setSavingVariety(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Anna kasville nimi.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/plants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          seasonYear: Number(seasonYear),
          varietyId: selectedVariety?.id ?? null,
          zoneId: zoneId || null,
          status,
          plantedAt: plantedAt ? new Date(plantedAt).toISOString() : null,
          seedSource: seedSource.trim() || null,
          substrate: substrate.trim() || null,
          potSizeLiters: potSizeLiters ? Number(potSizeLiters) : null,
          fertilizerPlan: fertilizerPlan.trim() || null,
          notes: notes.trim() || null,
          isPublic,
        }),
      });
      const data = (await res.json()) as {
        plant?: { slug: string };
        error?: string;
      };
      if (!res.ok || !data.plant) {
        setError(data.error ?? "Kasvin luonti epäonnistui.");
        setSubmitting(false);
        return;
      }
      showToast("Uusi kasvi lisätty Versoon!", "success");
      router.push(`/kasvit/${data.plant.slug}`);
      router.refresh();
    } catch {
      setError("Yhteysvirhe tallennettaessa.");
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.layout}>
      <div className="page-header">
        <div>
          <Link
            href="/"
            className="muted"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: "0.86rem",
              marginBottom: 6,
            }}
          >
            <ArrowLeft size={14} /> Takaisin puutarhaan
          </Link>
          <h1>Lisää uusi kasvi</h1>
          <p className="page-subtitle">
            Valitse lajike kirjastosta tai hae perustiedot maksutta Wikipediasta,
            Wikidatasta ja GBIF:stä.
          </p>
        </div>
      </div>

      {/* Variety lookup panel */}
      <section className="card card-padded">
        <h2 style={{ marginBottom: 12 }}>1. Lajike & perustiedot</h2>

        {selectedVariety && (
          <div className={styles.selectedBanner} style={{ marginBottom: 14 }}>
            <div>
              <Check size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
              <strong>{selectedVariety.name}</strong>
              {selectedVariety.scientificName && (
                <span> · <em>{selectedVariety.scientificName}</em></span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSelectedVariety(null)}
            >
              Vaihda
            </button>
          </div>
        )}

        <div className={styles.searchBar}>
          <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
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
              placeholder="Etsi lajiketta (esim. Aji Cristal, Carolina Reaper, Profi)..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              style={{ paddingLeft: 38 }}
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExternalLookup}
            disabled={searchingExternal}
          >
            <Globe size={16} />
            <span>
              {searchingExternal
                ? "Haetaan..."
                : "Hae avoimista lähteistä"}
            </span>
          </button>
        </div>

        {lookupError && (
          <div className="form-error" style={{ marginTop: 12 }}>
            {lookupError}
          </div>
        )}

        {externalCandidate && (
          <div className={styles.externalBox}>
            <div className={styles.externalHeader}>
              <div>
                <span className="badge badge-moss" style={{ marginBottom: 6 }}>
                  {externalCandidate.sourcesUsed.join(" · ")}
                </span>
                <h3>{externalCandidate.name}</h3>
                {externalCandidate.scientificName && (
                  <p className="muted" style={{ margin: "2px 0", fontStyle: "italic" }}>
                    {externalCandidate.scientificName}
                  </p>
                )}
              </div>
              {externalCandidate.imageUrl && (
                <img
                  src={externalCandidate.imageUrl}
                  alt={externalCandidate.name}
                  className={styles.externalImg}
                />
              )}
            </div>
            {externalCandidate.summary && (
              <p style={{ margin: 0, fontSize: "0.9rem" }}>
                {externalCandidate.summary}
              </p>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span className="badge">
                {CATEGORY_LABELS[externalCandidate.category]}
              </span>
              {formatScoville(
                externalCandidate.shuMin,
                externalCandidate.shuMax
              ) && (
                <span className="badge badge-chili">
                  {formatScoville(
                    externalCandidate.shuMin,
                    externalCandidate.shuMax
                  )}
                </span>
              )}
              <span className="badge">
                Idätys {externalCandidate.germinationTempMinC}–
                {externalCandidate.germinationTempMaxC} °C
              </span>
              <span className="badge">
                Ruukku ~{externalCandidate.potSizeLiters} L
              </span>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={saveExternalAndSelect}
                disabled={savingVariety}
              >
                {savingVariety
                  ? "Tallennetaan..."
                  : "Tallenna kirjastoon ja valitse"}
              </button>
            </div>
          </div>
        )}

        <div className={styles.searchResults}>
          {localMatches.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => chooseVariety(v)}
              className={`${styles.resultItem} ${selectedVariety?.id === v.id ? styles.resultItemActive : ""}`}
            >
              <strong style={{ fontSize: "0.92rem" }}>{v.name}</strong>
              <span className="field-hint">
                {CATEGORY_LABELS[v.category as keyof typeof CATEGORY_LABELS] ??
                  v.category}
                {formatScoville(v.shuMin, v.shuMax)
                  ? ` · ${formatScoville(v.shuMin, v.shuMax)}`
                  : ""}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Plant details form */}
      <form className="card card-padded" onSubmit={handleSubmit}>
        <h2 style={{ marginBottom: 16 }}>2. Kasvin tiedot</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="plant-name">Kasvin nimi *</label>
            <input
              id="plant-name"
              className="input"
              required
              placeholder="esim. Aji Cristal #1"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plant-season">Kausi (vuosi)</label>
            <input
              id="plant-season"
              type="number"
              className="input"
              min={2000}
              max={2100}
              value={seasonYear}
              onChange={(e) => setSeasonYear(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label htmlFor="plant-zone">Kasvatusalue</label>
            <select
              id="plant-zone"
              className="select"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
            >
              <option value="">Ei valittu</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="plant-status">Kasvuvaihe</label>
            <select
              id="plant-status"
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as PlantStatus)}
            >
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="plant-planted">Kylvöpäivä</label>
            <input
              id="plant-planted"
              type="date"
              className="input"
              value={plantedAt}
              onChange={(e) => setPlantedAt(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plant-pot">Ruukun koko (litraa)</label>
            <input
              id="plant-pot"
              type="number"
              step={0.5}
              min={0.1}
              className="input"
              placeholder="esim. 12"
              value={potSizeLiters}
              onChange={(e) => setPotSizeLiters(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plant-seed-source">Siemenlähde</label>
            <input
              id="plant-seed-source"
              className="input"
              placeholder="esim. Fataliiseeds / omat siemenet"
              value={seedSource}
              onChange={(e) => setSeedSource(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plant-substrate">Kasvualusta / multa</label>
            <input
              id="plant-substrate"
              className="input"
              placeholder="esim. Kekkilä Chilimulta + perliitti"
              value={substrate}
              onChange={(e) => setSubstrate(e.target.value)}
            />
          </div>
        </div>

        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="plant-fert">Lannoitussuunnitelma (valinnainen)</label>
          <input
            id="plant-fert"
            className="input"
            placeholder="esim. BioBizz Grow kasvuvaiheessa, Bloom kukinnassa"
            value={fertilizerPlan}
            onChange={(e) => setFertilizerPlan(e.target.value)}
          />
        </div>

        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="plant-notes">Alkuperäiset muistiinpanot</label>
          <textarea
            id="plant-notes"
            className="textarea"
            placeholder="Esim. idätys lautalla 27 °C lämpömatolla..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <label className="checkbox-row" style={{ marginTop: 16 }}>
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
          />
          <span>Näytä tämä kasvi julkisessa puutarhanäkymässä</span>
        </label>

        {error && (
          <div className="form-error" style={{ marginTop: 16 }}>
            {error}
          </div>
        )}

        <div className={styles.submitRow} style={{ marginTop: 20 }}>
          <Link href="/" className="btn btn-secondary">
            Peruuta
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? "Luodaan..." : "Luo kasvi"}
          </button>
        </div>
      </form>
    </div>
  );
}
