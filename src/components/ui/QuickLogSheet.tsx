"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, X, Plus } from "lucide-react";
import type { LogEventType } from "@/db/schema";
import { LOG_EVENT_LABELS } from "@/lib/labels";
import { useToast } from "./ToastProvider";
import styles from "./QuickLogSheet.module.css";

interface QuickLogSheetProps {
  open: boolean;
  onClose: () => void;
  plants: Array<{ id: string; slug: string; name: string }>;
  defaultPlantSlug?: string;
}

const QUICK_TYPES: LogEventType[] = [
  "watering",
  "fertilizing",
  "note",
  "measurement",
  "harvest",
  "repotting",
  "pruning",
  "photo",
];

export function QuickLogSheet({
  open,
  onClose,
  plants,
  defaultPlantSlug,
}: QuickLogSheetProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [plantSlug, setPlantSlug] = useState(
    defaultPlantSlug || plants[0]?.slug || ""
  );
  const [eventType, setEventType] = useState<LogEventType>("watering");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [waterMl, setWaterMl] = useState("");
  const [fertilizerName, setFertilizerName] = useState("");
  const [fertilizerDose, setFertilizerDose] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [harvestGrams, setHarvestGrams] = useState("");
  const [harvestCount, setHarvestCount] = useState("");
  const [potSizeLiters, setPotSizeLiters] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultPlantSlug) {
      setPlantSlug(defaultPlantSlug);
    } else if (!plantSlug && plants[0]?.slug) {
      setPlantSlug(plants[0].slug);
    }
  }, [defaultPlantSlug, plants, plantSlug]);

  if (!open) return null;

  const resetAndClose = () => {
    setTitle("");
    setBody("");
    setWaterMl("");
    setFertilizerName("");
    setFertilizerDose("");
    setHeightCm("");
    setHarvestGrams("");
    setHarvestCount("");
    setPotSizeLiters("");
    setFiles([]);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plantSlug) {
      setError("Valitse ensin kasvi.");
      return;
    }

    setSaving(true);
    setError(null);

    const metrics: Record<string, string | number> = {};
    if (waterMl) metrics.waterMl = Number(waterMl);
    if (fertilizerName.trim()) metrics.fertilizerName = fertilizerName.trim();
    if (fertilizerDose.trim()) metrics.fertilizerDose = fertilizerDose.trim();
    if (heightCm) metrics.heightCm = Number(heightCm);
    if (harvestGrams) metrics.harvestGrams = Number(harvestGrams);
    if (harvestCount) metrics.harvestCount = Number(harvestCount);
    if (potSizeLiters) metrics.potSizeLiters = Number(potSizeLiters);

    const formData = new FormData();
    formData.append("eventType", eventType);
    formData.append("title", title.trim() || LOG_EVENT_LABELS[eventType]);
    if (body.trim()) formData.append("body", body.trim());
    if (Object.keys(metrics).length > 0) {
      formData.append("metrics", JSON.stringify(metrics));
    }
    formData.append("isPublic", String(isPublic));
    for (const f of files) {
      formData.append("photos", f);
    }

    try {
      const res = await fetch(`/api/plants/${plantSlug}/logs`, {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Kirjauksen tallennus epäonnistui.");
        setSaving(false);
        return;
      }
      showToast("Merkintä tallennettu kasvupäiväkirjaan!", "success");
      setSaving(false);
      resetAndClose();
      router.refresh();
    } catch {
      setError("Yhteysvirhe tallennettaessa.");
      setSaving(false);
    }
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Pikakirjaus"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <form className={styles.sheet} onSubmit={handleSubmit}>
        <div className={styles.header}>
          <div>
            <h2>Pikakirjaus</h2>
            <p className="field-hint" style={{ margin: "2px 0 0" }}>
              Kirjaa hoito, mittaus tai kuva suoraan teltan ääreltä.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={resetAndClose}
            aria-label="Sulje"
          >
            <X size={20} />
          </button>
        </div>

        {plants.length === 0 ? (
          <div className="empty-state">
            <h3>Ei vielä kasveja</h3>
            <p>Lisää ensin ensimmäinen kasvi, jotta voit kirjata merkintöjä.</p>
            <Link
              href="/kasvit/uusi"
              className="btn btn-primary"
              onClick={resetAndClose}
            >
              <Plus size={16} />
              Lisää kasvi
            </Link>
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="quick-plant">Kasvi</label>
              <select
                id="quick-plant"
                className="select"
                value={plantSlug}
                onChange={(e) => setPlantSlug(e.target.value)}
              >
                {plants.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Tapahtuma</label>
              <div className={styles.chips}>
                {QUICK_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`${styles.chip} ${eventType === t ? styles.chipActive : ""}`}
                    onClick={() => setEventType(t)}
                  >
                    {LOG_EVENT_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            {eventType === "watering" && (
              <div className="field">
                <label htmlFor="q-water">Määrä (ml, valinnainen)</label>
                <input
                  id="q-water"
                  type="number"
                  min={0}
                  step={50}
                  placeholder="esim. 500"
                  className="input"
                  value={waterMl}
                  onChange={(e) => setWaterMl(e.target.value)}
                />
              </div>
            )}

            {eventType === "fertilizing" && (
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="q-fert-name">Lannoite</label>
                  <input
                    id="q-fert-name"
                    className="input"
                    placeholder="esim. BioBizz Grow"
                    value={fertilizerName}
                    onChange={(e) => setFertilizerName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="q-fert-dose">Annos</label>
                  <input
                    id="q-fert-dose"
                    className="input"
                    placeholder="esim. 2 ml / l"
                    value={fertilizerDose}
                    onChange={(e) => setFertilizerDose(e.target.value)}
                  />
                </div>
              </div>
            )}

            {eventType === "measurement" && (
              <div className="field">
                <label htmlFor="q-height">Korkeus (cm)</label>
                <input
                  id="q-height"
                  type="number"
                  step={0.5}
                  min={0}
                  className="input"
                  placeholder="esim. 32"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                />
              </div>
            )}

            {eventType === "harvest" && (
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="q-grams">Sato (g)</label>
                  <input
                    id="q-grams"
                    type="number"
                    min={0}
                    className="input"
                    placeholder="esim. 85"
                    value={harvestGrams}
                    onChange={(e) => setHarvestGrams(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="q-count">Kappalemäärä</label>
                  <input
                    id="q-count"
                    type="number"
                    min={0}
                    className="input"
                    placeholder="esim. 6"
                    value={harvestCount}
                    onChange={(e) => setHarvestCount(e.target.value)}
                  />
                </div>
              </div>
            )}

            {eventType === "repotting" && (
              <div className="field">
                <label htmlFor="q-pot">Uusi ruukun koko (litraa)</label>
                <input
                  id="q-pot"
                  type="number"
                  step={0.5}
                  min={0.1}
                  className="input"
                  placeholder="esim. 10"
                  value={potSizeLiters}
                  onChange={(e) => setPotSizeLiters(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="q-title">Otsikko (valinnainen)</label>
              <input
                id="q-title"
                className="input"
                placeholder={LOG_EVENT_LABELS[eventType]}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="q-body">Muistiinpano</label>
              <textarea
                id="q-body"
                className="textarea"
                placeholder="Havaintoja lehdistä, nupuista, mullasta..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            <div>
              <label className={styles.photoLabel}>
                <Camera size={19} />
                <span>
                  {files.length > 0
                    ? `${files.length} kuva(a) valittu — lisää tai vaihda`
                    : "Ota kuva kameralla tai valitse galleriasta"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  className="sr-only"
                  onChange={(e) =>
                    setFiles(e.target.files ? Array.from(e.target.files) : [])
                  }
                />
              </label>
              {files.length > 0 && (
                <div className={styles.filePreviewList}>
                  {files.map((f, i) => (
                    <span key={`${f.name}-${i}`} className="badge badge-moss">
                      {f.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>Näytä julkisessa puutarhanäkymässä</span>
            </label>

            {error && <div className="form-error">{error}</div>}

            <div className={styles.actions}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetAndClose}
              >
                Peruuta
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? "Tallennetaan..." : "Tallenna merkintä"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
