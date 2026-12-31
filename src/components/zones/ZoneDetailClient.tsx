"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  Save,
  Trash2,
} from "lucide-react";
import type { AlertCondition, ZoneType } from "@/db/schema";
import {
  ALERT_CONDITION_LABELS,
  ZONE_TYPE_LABELS,
  formatFinnishDateTime,
} from "@/lib/labels";
import { TelemetryChart } from "@/components/telemetry/TelemetryChart";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./Zones.module.css";

interface ZoneData {
  id: string;
  slug: string;
  name: string;
  zoneType: ZoneType;
  description: string | null;
  dimensionsCm: string | null;
  lightingSpec: string | null;
  targetTempMinC: number | null;
  targetTempMaxC: number | null;
  targetHumidityMinPct: number | null;
  targetHumidityMaxPct: number | null;
  targetVpdMinKpa: number | null;
  targetVpdMaxKpa: number | null;
  isPublic: boolean;
  isPublicTelemetry: boolean;
}

interface SensorItem {
  id: string;
  sensorKey: string;
  label: string;
  unit: string;
  plantId: string | null;
  isDerived: boolean;
}

interface AlertRuleItem {
  id: string;
  sensorId: string;
  sensorLabel: string;
  sensorUnit: string;
  name: string;
  condition: AlertCondition;
  threshold: number;
  cooldownMinutes: number;
  webhookUrl: string | null;
}

interface AlertEventItem {
  id: string;
  message: string;
  createdAt: string;
  acknowledgedAt: string | null;
}

interface ZoneDetailClientProps {
  zone: ZoneData;
  sensors: SensorItem[];
  plants: Array<{ id: string; slug: string; name: string }>;
  rules: AlertRuleItem[];
  events: AlertEventItem[];
  canSeeTelemetry: boolean;
  canEdit: boolean;
  isAdmin: boolean;
}

export function ZoneDetailClient({
  zone,
  sensors,
  plants,
  rules,
  events,
  canSeeTelemetry,
  canEdit,
  isAdmin,
}: ZoneDetailClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  // Zone settings form
  const [showSettings, setShowSettings] = useState(false);
  const [tempMin, setTempMin] = useState(
    zone.targetTempMinC != null ? String(zone.targetTempMinC) : ""
  );
  const [tempMax, setTempMax] = useState(
    zone.targetTempMaxC != null ? String(zone.targetTempMaxC) : ""
  );
  const [humMin, setHumMin] = useState(
    zone.targetHumidityMinPct != null ? String(zone.targetHumidityMinPct) : ""
  );
  const [humMax, setHumMax] = useState(
    zone.targetHumidityMaxPct != null ? String(zone.targetHumidityMaxPct) : ""
  );
  const [vpdMin, setVpdMin] = useState(
    zone.targetVpdMinKpa != null ? String(zone.targetVpdMinKpa) : ""
  );
  const [vpdMax, setVpdMax] = useState(
    zone.targetVpdMaxKpa != null ? String(zone.targetVpdMaxKpa) : ""
  );
  const [isPublic, setIsPublic] = useState(zone.isPublic);
  const [isPublicTelemetry, setIsPublicTelemetry] = useState(
    zone.isPublicTelemetry
  );

  // New alert rule form
  const [ruleSensorId, setRuleSensorId] = useState(sensors[0]?.id ?? "");
  const [ruleName, setRuleName] = useState("");
  const [ruleCondition, setRuleCondition] = useState<AlertCondition>("gt");
  const [ruleThreshold, setRuleThreshold] = useState("");
  const [ruleWebhook, setRuleWebhook] = useState("");

  // Sensor rename draft
  const [sensorLabels, setSensorLabels] = useState<Record<string, string>>(
    Object.fromEntries(sensors.map((s) => [s.id, s.label]))
  );
  const [sensorPlants, setSensorPlants] = useState<Record<string, string>>(
    Object.fromEntries(sensors.map((s) => [s.id, s.plantId ?? ""]))
  );

  const activeEvents = events.filter((e) => !e.acknowledgedAt);

  const saveZoneSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/zones/${zone.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetTempMinC: tempMin ? Number(tempMin) : null,
        targetTempMaxC: tempMax ? Number(tempMax) : null,
        targetHumidityMinPct: humMin ? Number(humMin) : null,
        targetHumidityMaxPct: humMax ? Number(humMax) : null,
        targetVpdMinKpa: vpdMin ? Number(vpdMin) : null,
        targetVpdMaxKpa: vpdMax ? Number(vpdMax) : null,
        isPublic,
        isPublicTelemetry,
      }),
    });
    if (res.ok) {
      showToast("Alueen tavoitearvot ja julkisuus tallennettu!", "success");
      setShowSettings(false);
      router.refresh();
    } else {
      showToast("Tallennus epäonnistui.", "error");
    }
  };

  const saveSensor = async (sensorId: string) => {
    const res = await fetch(`/api/v1/sensors/${sensorId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: sensorLabels[sensorId]?.trim(),
        plantId: sensorPlants[sensorId] || null,
      }),
    });
    if (res.ok) {
      showToast("Anturin tiedot päivitetty!", "success");
      router.refresh();
    } else {
      showToast("Päivitys epäonnistui.", "error");
    }
  };

  const createAlertRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleSensorId || !ruleName.trim() || !ruleThreshold) return;
    const res = await fetch("/api/v1/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sensorId: ruleSensorId,
        name: ruleName.trim(),
        condition: ruleCondition,
        threshold: Number(ruleThreshold),
        webhookUrl: ruleWebhook.trim() || null,
      }),
    });
    if (res.ok) {
      setRuleName("");
      setRuleThreshold("");
      setRuleWebhook("");
      showToast("Hälytyssääntö lisätty!", "success");
      router.refresh();
    } else {
      showToast("Säännön lisäys epäonnistui.", "error");
    }
  };

  const deleteAlertRule = async (ruleId: string) => {
    const res = await fetch(`/api/v1/alerts?ruleId=${ruleId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Hälytyssääntö poistettu.", "info");
      router.refresh();
    }
  };

  const ackEvent = async (eventId: string) => {
    const res = await fetch(`/api/v1/alerts/${eventId}/ack`, {
      method: "POST",
    });
    if (res.ok) {
      showToast("Hälytys kuitattu!", "success");
      router.refresh();
    }
  };

  return (
    <div className={styles.stack}>
      <div className="page-header">
        <div>
          <Link
            href="/alueet"
            className="muted"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: "0.86rem",
              marginBottom: 6,
            }}
          >
            <ArrowLeft size={14} /> Kaikki alueet
          </Link>
          <h1>{zone.name}</h1>
          <p className="page-subtitle">
            {ZONE_TYPE_LABELS[zone.zoneType]}
            {zone.dimensionsCm ? ` · ${zone.dimensionsCm}` : ""}
            {zone.lightingSpec ? ` · ${zone.lightingSpec}` : ""}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowSettings((v) => !v)}
          >
            Tavoitearvot & julkisuus
          </button>
        )}
      </div>

      {showSettings && isAdmin && (
        <form className="card card-padded" onSubmit={saveZoneSettings}>
          <h2 style={{ marginBottom: 14 }}>Alueen asetukset</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="zt-min">Tavoitelämpö min (°C)</label>
              <input
                id="zt-min"
                type="number"
                step={0.5}
                className="input"
                value={tempMin}
                onChange={(e) => setTempMin(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="zt-max">Tavoitelämpö max (°C)</label>
              <input
                id="zt-max"
                type="number"
                step={0.5}
                className="input"
                value={tempMax}
                onChange={(e) => setTempMax(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="zh-min">Tavoitekosteus min (%)</label>
              <input
                id="zh-min"
                type="number"
                className="input"
                value={humMin}
                onChange={(e) => setHumMin(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="zh-max">Tavoitekosteus max (%)</label>
              <input
                id="zh-max"
                type="number"
                className="input"
                value={humMax}
                onChange={(e) => setHumMax(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="zv-min">Tavoite-VPD min (kPa)</label>
              <input
                id="zv-min"
                type="number"
                step={0.1}
                className="input"
                value={vpdMin}
                onChange={(e) => setVpdMin(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="zv-max">Tavoite-VPD max (kPa)</label>
              <input
                id="zv-max"
                type="number"
                step={0.1}
                className="input"
                value={vpdMax}
                onChange={(e) => setVpdMax(e.target.value)}
              />
            </div>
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
              <span>Näytä anturikäppyrät julkisesti</span>
            </label>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button type="submit" className="btn btn-primary">
              Tallenna
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowSettings(false)}
            >
              Peruuta
            </button>
          </div>
        </form>
      )}

      {/* Active Alerts */}
      {activeEvents.length > 0 && canSeeTelemetry && (
        <section className="card card-padded">
          <h2 style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <AlertTriangle size={19} style={{ color: "var(--danger)" }} />
            Aktiiviset hälytykset ({activeEvents.length})
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {activeEvents.map((ev) => (
              <div key={ev.id} className={styles.alertRow}>
                <div>
                  <strong>{ev.message}</strong>
                  <div style={{ fontSize: "0.78rem", opacity: 0.85 }}>
                    {formatFinnishDateTime(ev.createdAt)}
                  </div>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => ackEvent(ev.id)}
                  >
                    <Check size={14} /> Kuittaa
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Charts */}
      {canSeeTelemetry ? (
        <TelemetryChart zoneId={zone.id} initialRange="24h" />
      ) : (
        <div className="empty-state">
          <h3>Alueen mittaustiedot ovat yksityisiä</h3>
          <p>Kirjaudu sisään nähdäksesi tämän alueen käppyrät ja anturit.</p>
        </div>
      )}

      {/* Plants currently in this zone */}
      <section className="card card-padded">
        <h2 style={{ marginBottom: 12 }}>Kasvit tällä alueella ({plants.length})</h2>
        {plants.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Tällä alueella ei ole vielä kasveja.
          </p>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {plants.map((p) => (
              <Link
                key={p.id}
                href={`/kasvit/${p.slug}`}
                className="btn btn-secondary btn-sm"
              >
                {p.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Sensor configuration (editors) */}
      {canEdit && sensors.length > 0 && (
        <section className="card card-padded">
          <h2 style={{ marginBottom: 6 }}>Anturit</h2>
          <p className="field-hint" style={{ margin: "0 0 12px" }}>
            Voit nimetä löydetyt anturit ja kytkeä maankosteusanturin yksittäiseen kasviin.
          </p>
          {sensors.map((s) => (
            <div key={s.id} className={styles.sensorRow}>
              <div>
                <div className="font-mono" style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  {s.sensorKey} {s.unit ? `(${s.unit})` : ""}
                  {s.isDerived ? " · automaattinen" : ""}
                </div>
              </div>
              <input
                className="input"
                aria-label={`Anturin ${s.sensorKey} nimi`}
                value={sensorLabels[s.id] ?? s.label}
                onChange={(e) =>
                  setSensorLabels((prev) => ({
                    ...prev,
                    [s.id]: e.target.value,
                  }))
                }
              />
              <select
                className="select"
                aria-label={`Kytke anturi ${s.sensorKey} kasviin`}
                value={sensorPlants[s.id] ?? ""}
                onChange={(e) =>
                  setSensorPlants((prev) => ({
                    ...prev,
                    [s.id]: e.target.value,
                  }))
                }
              >
                <option value="">Koko alue</option>
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => saveSensor(s.id)}
              >
                <Save size={14} /> Tallenna
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Alert rules */}
      {canEdit && sensors.length > 0 && (
        <section className="card card-padded">
          <h2 style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <Bell size={18} /> Hälytysrajat
          </h2>

          {rules.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 18 }}>
              {rules.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 12px",
                    background: "var(--bg)",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div>
                    <strong>{r.name}</strong>
                    <div className="field-hint">
                      {r.sensorLabel} · {ALERT_CONDITION_LABELS[r.condition]}{" "}
                      {r.threshold} {r.sensorUnit}
                      {r.webhookUrl ? " · webhook käytössä" : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => deleteAlertRule(r.id)}
                    aria-label="Poista hälytyssääntö"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={createAlertRule} className="form-grid" style={{ alignItems: "end" }}>
            <div className="field">
              <label htmlFor="ar-sensor">Anturi</label>
              <select
                id="ar-sensor"
                className="select"
                value={ruleSensorId}
                onChange={(e) => setRuleSensorId(e.target.value)}
              >
                {sensors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.sensorKey})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ar-name">Hälytyksen nimi</label>
              <input
                id="ar-name"
                className="input"
                placeholder="esim. Liian kuuma teltta"
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ar-cond">Ehto</label>
              <select
                id="ar-cond"
                className="select"
                value={ruleCondition}
                onChange={(e) =>
                  setRuleCondition(e.target.value as AlertCondition)
                }
              >
                <option value="gt">Yli rajan (&gt;)</option>
                <option value="lt">Alle rajan (&lt;)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ar-thr">Raja-arvo</label>
              <input
                id="ar-thr"
                type="number"
                step={0.1}
                className="input"
                required
                placeholder="esim. 30"
                value={ruleThreshold}
                onChange={(e) => setRuleThreshold(e.target.value)}
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="ar-wh">Webhook URL (valinnainen: ntfy.sh / Discord)</label>
              <input
                id="ar-wh"
                type="url"
                className="input"
                placeholder="https://ntfy.sh/oma-verso-kanava"
                value={ruleWebhook}
                onChange={(e) => setRuleWebhook(e.target.value)}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                Lisää hälytyssääntö
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
