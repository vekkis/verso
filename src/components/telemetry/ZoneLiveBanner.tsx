import React from "react";
import Link from "next/link";
import {
  Thermometer,
  Droplets,
  Wind,
  Sprout,
  Sun,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import type { ZoneLatestSummary } from "@/lib/telemetry/queries";
import { getVpdStageLabel } from "@/lib/telemetry/vpd";
import { formatRelativeTimeFi } from "@/lib/labels";
import styles from "./ZoneLiveBanner.module.css";

interface ZoneLiveBannerProps {
  zone: {
    slug: string;
    name: string;
  };
  telemetry: ZoneLatestSummary;
}

export function ZoneLiveBanner({ zone, telemetry }: ZoneLiveBannerProps) {
  const find = (type: string) =>
    telemetry.readings.find((r) => r.metricType === type);

  const temp = find("temperature");
  const hum = find("humidity");
  const vpd = find("vpd");
  const soil = find("soil_moisture");
  const relay = find("relay_state");
  const vpdInfo = vpd ? getVpdStageLabel(vpd.value) : null;

  return (
    <Link href={`/alueet/${zone.slug}`} className={styles.banner}>
      <div className={styles.left}>
        <div className={styles.titleRow}>
          <span
            className={`${styles.dot} ${telemetry.onlineCount === 0 ? styles.dotOffline : ""}`}
          />
          <span>{zone.name}</span>
          {telemetry.activeAlerts > 0 && (
            <span className="badge badge-danger">
              <AlertTriangle size={12} />
              {telemetry.activeAlerts} hälytys
            </span>
          )}
        </div>
        <span className={styles.meta}>
          {telemetry.lastSeenAt
            ? `Päivitetty ${formatRelativeTimeFi(telemetry.lastSeenAt)}`
            : "Ei vielä anturidataa — klikkaa nähdäksesi ohjeet"}
        </span>
      </div>

      <div className={styles.metrics}>
        {temp && (
          <div className={styles.metric}>
            <Thermometer size={16} style={{ color: "var(--chili)" }} />
            <span className={styles.metricVal}>{temp.value} °C</span>
          </div>
        )}
        {hum && (
          <div className={styles.metric}>
            <Droplets size={16} style={{ color: "var(--water)" }} />
            <span className={styles.metricVal}>{hum.value} %</span>
          </div>
        )}
        {vpd && (
          <div className={styles.metric}>
            <Wind size={16} style={{ color: "var(--moss)" }} />
            <span className={styles.metricVal}>{vpd.value} kPa</span>
            {vpdInfo && (
              <span className="badge badge-moss">{vpdInfo.label}</span>
            )}
          </div>
        )}
        {soil && (
          <div className={styles.metric}>
            <Sprout size={16} style={{ color: "var(--ochre)" }} />
            <span className={styles.metricVal}>{soil.value} %</span>
            <span className={styles.metricLabel}>multa</span>
          </div>
        )}
        {relay && (
          <div className={styles.metric}>
            <Sun
              size={16}
              style={{
                color: relay.value >= 0.5 ? "var(--ochre)" : "var(--ink-muted)",
              }}
            />
            <span className={styles.metricLabel}>
              {relay.value >= 0.5 ? "Valo päällä" : "Valo pois"}
            </span>
          </div>
        )}
        <ArrowRight size={17} style={{ color: "var(--ink-muted)" }} />
      </div>
    </Link>
  );
}
