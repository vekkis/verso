"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
} from "recharts";
import { RefreshCw } from "lucide-react";
import type { SensorSeries, TelemetryRange } from "@/lib/telemetry/queries";
import { getVpdStageLabel } from "@/lib/telemetry/vpd";
import { formatRelativeTimeFi } from "@/lib/labels";
import styles from "./TelemetryChart.module.css";

interface ZoneTargets {
  id: string;
  name: string;
  targetTempMinC?: number | null;
  targetTempMaxC?: number | null;
  targetHumidityMinPct?: number | null;
  targetHumidityMaxPct?: number | null;
  targetVpdMinKpa?: number | null;
  targetVpdMaxKpa?: number | null;
}

interface TelemetryChartProps {
  zoneId: string;
  initialRange?: TelemetryRange;
}

const RANGES: Array<{ value: TelemetryRange; label: string }> = [
  { value: "6h", label: "6 t" },
  { value: "24h", label: "24 t" },
  { value: "7d", label: "7 pv" },
  { value: "30d", label: "30 pv" },
  { value: "all", label: "Kaikki" },
];

const METRIC_COLORS: Record<string, string> = {
  temperature: "#c84b31",
  humidity: "#2c6e85",
  vpd: "#3b7a57",
  soil_moisture: "#8d6346",
  light: "#c68b2c",
  co2: "#55635c",
  relay_state: "#1f4e3d",
};

function formatAxisTime(iso: string, range: TelemetryRange): string {
  const d = new Date(iso);
  if (range === "6h" || range === "24h") {
    return new Intl.DateTimeFormat("fi-FI", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  }
  return new Intl.DateTimeFormat("fi-FI", {
    day: "numeric",
    month: "numeric",
  }).format(d);
}

function getTargetBand(
  sensor: SensorSeries,
  zone: ZoneTargets | null
): { min: number; max: number; label: string } | null {
  if (!zone) return null;
  if (
    sensor.metricType === "temperature" &&
    zone.targetTempMinC != null &&
    zone.targetTempMaxC != null
  ) {
    return {
      min: zone.targetTempMinC,
      max: zone.targetTempMaxC,
      label: `Tavoite: ${zone.targetTempMinC}–${zone.targetTempMaxC} °C`,
    };
  }
  if (
    sensor.metricType === "humidity" &&
    zone.targetHumidityMinPct != null &&
    zone.targetHumidityMaxPct != null
  ) {
    return {
      min: zone.targetHumidityMinPct,
      max: zone.targetHumidityMaxPct,
      label: `Tavoite: ${zone.targetHumidityMinPct}–${zone.targetHumidityMaxPct} %`,
    };
  }
  if (
    sensor.metricType === "vpd" &&
    zone.targetVpdMinKpa != null &&
    zone.targetVpdMaxKpa != null
  ) {
    return {
      min: zone.targetVpdMinKpa,
      max: zone.targetVpdMaxKpa,
      label: `Tavoite: ${zone.targetVpdMinKpa}–${zone.targetVpdMaxKpa} kPa`,
    };
  }
  return null;
}

export function TelemetryChart({
  zoneId,
  initialRange = "24h",
}: TelemetryChartProps) {
  const [range, setRange] = useState<TelemetryRange>(initialRange);
  const [series, setSeries] = useState<SensorSeries[]>([]);
  const [zone, setZone] = useState<ZoneTargets | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/v1/zones/${zoneId}/telemetry?range=${range}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          zone?: ZoneTargets;
          series?: SensorSeries[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Mittaustietojen haku epäonnistui.");
        }
        if (!active) return;
        setZone(data.zone ?? null);
        const list = data.series ?? [];
        setSeries(list);
        setSelectedId((prev) =>
          prev && list.some((s) => s.id === prev) ? prev : (list[0]?.id ?? null)
        );
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Yhteysvirhe.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [zoneId, range, refreshTick]);

  const activeSensor = series.find((s) => s.id === selectedId) ?? series[0] ?? null;
  const targetBand = activeSensor ? getTargetBand(activeSensor, zone) : null;
  const strokeColor = activeSensor
    ? METRIC_COLORS[activeSensor.metricType] ?? "#1f4e3d"
    : "#1f4e3d";

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.rangeGroup} role="tablist" aria-label="Aikaväli">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              role="tab"
              aria-selected={range === r.value}
              className={`${styles.rangeBtn} ${range === r.value ? styles.rangeBtnActive : ""}`}
              onClick={() => setRange(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setRefreshTick((n) => n + 1)}
          disabled={loading}
        >
          <RefreshCw size={14} />
          <span>Päivitä</span>
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      {!loading && series.length === 0 && !error && (
        <div className="empty-state">
          <h3>Ei vielä anturidataa</h3>
          <p>
            Lisää ESP32- tai Raspberry Pi -laite{" "}
            <span className="font-mono">/asetukset/laitteet</span>-sivulla ja
            lähetä ensimmäinen lukema rajapintaan{" "}
            <span className="font-mono">POST /api/v1/telemetry</span>.
          </p>
        </div>
      )}

      {series.length > 0 && (
        <>
          <div className={styles.kpiGrid}>
            {series.map((s) => {
              const vpdInfo =
                s.metricType === "vpd" && s.latestValue != null
                  ? getVpdStageLabel(s.latestValue)
                  : null;
              const isRelay = s.metricType === "relay_state";
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`${styles.kpiCard} ${activeSensor?.id === s.id ? styles.kpiCardActive : ""}`}
                >
                  <div className={styles.kpiLabel}>
                    {s.label}
                    {s.isDerived ? " · laskettu" : ""}
                  </div>
                  <div className={styles.kpiValue}>
                    {s.latestValue == null
                      ? "—"
                      : isRelay
                        ? s.latestValue >= 0.5
                          ? "Päällä"
                          : "Pois"
                        : s.latestValue}
                    {s.latestValue != null && !isRelay && s.unit && (
                      <span className={styles.kpiUnit}>{s.unit}</span>
                    )}
                  </div>
                  <div className={styles.kpiMeta}>
                    {vpdInfo ? (
                      <span
                        className={
                          vpdInfo.tone === "alert"
                            ? "badge badge-danger"
                            : vpdInfo.tone === "warm"
                              ? "badge badge-ochre"
                              : vpdInfo.tone === "cool"
                                ? "badge badge-water"
                                : "badge badge-moss"
                        }
                      >
                        {vpdInfo.label}
                      </span>
                    ) : (
                      formatRelativeTimeFi(s.latestAt)
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {activeSensor && (
            <div className={styles.chartCard}>
              <div className={styles.chartHeader}>
                <div>
                  <h3>
                    {activeSensor.label}
                    {activeSensor.unit ? ` (${activeSensor.unit})` : ""}
                  </h3>
                  {targetBand && (
                    <span className={styles.chartTargetNote}>
                      {targetBand.label} (vihreä vyöhyke)
                    </span>
                  )}
                </div>
                <span className="field-hint">
                  {activeSensor.points.length} aikajaksoa
                </span>
              </div>

              {activeSensor.points.length === 0 ? (
                <p className="muted">
                  Valitulla aikavälillä ei ole mittauspisteitä tälle anturille.
                </p>
              ) : (
                <div style={{ width: "100%", height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={activeSensor.points}
                      margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id={`versoGrad-${activeSensor.id}`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor={strokeColor}
                            stopOpacity={0.28}
                          />
                          <stop
                            offset="95%"
                            stopColor={strokeColor}
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="ts"
                        tickFormatter={(val: string) =>
                          formatAxisTime(val, range)
                        }
                        stroke="var(--ink-muted)"
                        fontSize={12}
                        minTickGap={28}
                      />
                      <YAxis
                        stroke="var(--ink-muted)"
                        fontSize={12}
                        domain={["auto", "auto"]}
                      />
                      {targetBand && (
                        <ReferenceArea
                          y1={targetBand.min}
                          y2={targetBand.max}
                          fill="#3b7a57"
                          fillOpacity={0.12}
                          strokeOpacity={0}
                        />
                      )}
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const pt = payload[0].payload as {
                            avg: number;
                            min: number;
                            max: number;
                          };
                          return (
                            <div className={styles.tooltip}>
                              <div className={styles.tooltipTime}>
                                {new Intl.DateTimeFormat("fi-FI", {
                                  day: "numeric",
                                  month: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }).format(new Date(String(label)))}
                              </div>
                              <div className={styles.tooltipRow}>
                                Keskiarvo: <strong>{pt.avg}</strong>{" "}
                                {activeSensor.unit}
                              </div>
                              {pt.min !== pt.max && (
                                <div className={styles.tooltipRow}>
                                  Min / max: {pt.min} – {pt.max}{" "}
                                  {activeSensor.unit}
                                </div>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Area
                        type={
                          activeSensor.metricType === "relay_state"
                            ? "stepAfter"
                            : "monotone"
                        }
                        dataKey="avg"
                        stroke={strokeColor}
                        strokeWidth={2.2}
                        fill={`url(#versoGrad-${activeSensor.id})`}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
