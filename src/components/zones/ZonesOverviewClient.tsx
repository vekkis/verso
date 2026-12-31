"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Lock, Plus, Sprout } from "lucide-react";
import type { ZoneType } from "@/db/schema";
import type { ZoneLatestSummary } from "@/lib/telemetry/queries";
import { ZONE_TYPE_LABELS, formatRelativeTimeFi } from "@/lib/labels";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./Zones.module.css";

export interface ZoneOverviewItem {
  id: string;
  slug: string;
  name: string;
  zoneType: ZoneType;
  description: string | null;
  dimensionsCm: string | null;
  lightingSpec: string | null;
  isPublic: boolean;
  isPublicTelemetry: boolean;
  plantCount: number;
  telemetry: ZoneLatestSummary | null;
}

export function ZonesOverviewClient({
  zones,
  isAdmin,
  isAuthenticated,
}: {
  zones: ZoneOverviewItem[];
  isAdmin: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [zoneType, setZoneType] = useState<ZoneType>("grow_tent");
  const [dimensionsCm, setDimensionsCm] = useState("");
  const [lightingSpec, setLightingSpec] = useState("");
  const [description, setDescription] = useState("");
  const [tempMin, setTempMin] = useState("22");
  const [tempMax, setTempMax] = useState("28");
  const [humMin, setHumMin] = useState("50");
  const [humMax, setHumMax] = useState("70");
  const [isPublic, setIsPublic] = useState(true);
  const [isPublicTelemetry, setIsPublicTelemetry] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          zoneType,
          dimensionsCm: dimensionsCm.trim() || null,
          lightingSpec: lightingSpec.trim() || null,
          description: description.trim() || null,
          targetTempMinC: tempMin ? Number(tempMin) : null,
          targetTempMaxC: tempMax ? Number(tempMax) : null,
          targetHumidityMinPct: humMin ? Number(humMin) : null,
          targetHumidityMaxPct: humMax ? Number(humMax) : null,
          isPublic,
          isPublicTelemetry,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Alueen luonti epäonnistui.", "error");
      } else {
        showToast("Uusi kasvatusalue luotu!", "success");
        setShowCreate(false);
        setName("");
        setDimensionsCm("");
        setLightingSpec("");
        setDescription("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.stack}>
      {isAdmin && (
        <div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCreate((v) => !v)}
          >
            <Plus size={16} />
            <span>Lisää kasvatusalue</span>
          </button>
        </div>
      )}

      {showCreate && isAdmin && (
        <form className="card card-padded" onSubmit={handleCreate}>
          <h2 style={{ marginBottom: 14 }}>Uusi kasvatusalue</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="z-name">Nimi *</label>
              <input
                id="z-name"
                className="input"
                required
                placeholder="esim. Kasvatusteltta 100×100"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="z-type">Tyyppi</label>
              <select
                id="z-type"
                className="select"
                value={zoneType}
                onChange={(e) => setZoneType(e.target.value as ZoneType)}
              >
                {Object.entries(ZONE_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="z-dim">Mitat</label>
              <input
                id="z-dim"
                className="input"
                placeholder="esim. 80 × 80 × 180 cm"
                value={dimensionsCm}
                onChange={(e) => setDimensionsCm(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="z-light">Valaistus</label>
              <input
                id="z-light"
                className="input"
                placeholder="esim. 240 W LED"
                value={lightingSpec}
                onChange={(e) => setLightingSpec(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="z-tmin">Tavoitelämpö min (°C)</label>
              <input
                id="z-tmin"
                type="number"
                className="input"
                value={tempMin}
                onChange={(e) => setTempMin(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="z-tmax">Tavoitelämpö max (°C)</label>
              <input
                id="z-tmax"
                type="number"
                className="input"
                value={tempMax}
                onChange={(e) => setTempMax(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="z-hmin">Tavoitekosteus min (%)</label>
              <input
                id="z-hmin"
                type="number"
                className="input"
                value={humMin}
                onChange={(e) => setHumMin(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="z-hmax">Tavoitekosteus max (%)</label>
              <input
                id="z-hmax"
                type="number"
                className="input"
                value={humMax}
                onChange={(e) => setHumMax(e.target.value)}
              />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="z-desc">Kuvaus</label>
            <textarea
              id="z-desc"
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 14 }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>Julkinen alue</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isPublicTelemetry}
                onChange={(e) => setIsPublicTelemetry(e.target.checked)}
              />
              <span>Anturikäppyrät julkisia</span>
            </label>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              Tallenna alue
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowCreate(false)}
            >
              Peruuta
            </button>
          </div>
        </form>
      )}

      <div className={styles.grid}>
        {zones.map((z) => {
          const temp = z.telemetry?.readings.find((r) => r.metricType === "temperature");
          const hum = z.telemetry?.readings.find((r) => r.metricType === "humidity");
          const vpd = z.telemetry?.readings.find((r) => r.metricType === "vpd");

          return (
            <Link key={z.id} href={`/alueet/${z.slug}`} className={styles.card}>
              <div className={styles.cardTop}>
                <div>
                  <h2>{z.name}</h2>
                  <span className="field-hint">
                    {ZONE_TYPE_LABELS[z.zoneType]}
                    {z.dimensionsCm ? ` · ${z.dimensionsCm}` : ""}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {z.telemetry && z.telemetry.activeAlerts > 0 && (
                    <span className="badge badge-danger">
                      <AlertTriangle size={12} /> {z.telemetry.activeAlerts}
                    </span>
                  )}
                  {isAuthenticated && !z.isPublic && (
                    <span className="badge badge-ochre">
                      <Lock size={12} />
                    </span>
                  )}
                </div>
              </div>

              {z.description && (
                <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>
                  {z.description}
                </p>
              )}

              {z.telemetry && z.telemetry.readings.length > 0 ? (
                <div className={styles.metrics}>
                  {temp && (
                    <div className={styles.metricBox}>
                      <div className={styles.metricLabel}>Lämpö</div>
                      <div className={styles.metricValue}>{temp.value} °C</div>
                    </div>
                  )}
                  {hum && (
                    <div className={styles.metricBox}>
                      <div className={styles.metricLabel}>Kosteus</div>
                      <div className={styles.metricValue}>{hum.value} %</div>
                    </div>
                  )}
                  {vpd && (
                    <div className={styles.metricBox}>
                      <div className={styles.metricLabel}>VPD</div>
                      <div className={styles.metricValue}>{vpd.value} kPa</div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="field-hint">
                  {z.telemetry
                    ? "Ei vielä anturidataa tällä alueella."
                    : "Anturidata vain kirjautuneille."}
                </div>
              )}

              <div className={styles.cardFooter}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Sprout size={14} /> {z.plantCount} kasvia
                </span>
                <span>
                  {z.telemetry?.lastSeenAt
                    ? formatRelativeTimeFi(z.telemetry.lastSeenAt)
                    : "Avaa alue →"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
