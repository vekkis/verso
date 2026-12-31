"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, MapPin, Plus, Search, Sprout } from "lucide-react";
import type { PlantStatus, VarietyCategory } from "@/db/schema";
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  daysSince,
} from "@/lib/labels";
import { ScovilleMeter } from "@/components/ui/ScovilleMeter";
import styles from "./GardenClient.module.css";

export interface GardenPlantItem {
  id: string;
  slug: string;
  name: string;
  seasonYear: number;
  status: PlantStatus;
  plantedAt: string | null;
  germinatedAt: string | null;
  isPublic: boolean;
  zone: { id: string; slug: string; name: string } | null;
  variety: {
    id: string;
    name: string;
    scientificName: string | null;
    category: VarietyCategory;
    shuMin: number | null;
    shuMax: number | null;
    imageUrl: string | null;
  } | null;
  coverThumbPath: string | null;
}

interface GardenClientProps {
  plants: GardenPlantItem[];
  zones: Array<{ id: string; name: string }>;
  canEdit: boolean;
  isAuthenticated: boolean;
}

export function GardenClient({
  plants,
  zones,
  canEdit,
  isAuthenticated,
}: GardenClientProps) {
  const [query, setQuery] = useState("");
  const [season, setSeason] = useState("all");
  const [zoneId, setZoneId] = useState("all");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");

  const seasons = useMemo(() => {
    const set = new Set(plants.map((p) => p.seasonYear));
    return Array.from(set).sort((a, b) => b - a);
  }, [plants]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plants.filter((p) => {
      if (season !== "all" && String(p.seasonYear) !== season) return false;
      if (zoneId !== "all" && p.zone?.id !== zoneId) return false;
      if (category !== "all" && p.variety?.category !== category) return false;
      if (status !== "all" && p.status !== status) return false;
      if (q) {
        const hay = [
          p.name,
          p.variety?.name ?? "",
          p.variety?.scientificName ?? "",
          p.zone?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [plants, query, season, zoneId, category, status]);

  return (
    <>
      <div className={styles.filters}>
        <div className={styles.searchWrap} style={{ position: "relative" }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ink-muted)",
              pointerEvents: "none",
            }}
          />
          <input
            type="search"
            className="input"
            placeholder="Hae kasvia, lajiketta tai aluetta..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 38 }}
            aria-label="Hae kasveja"
          />
        </div>
        <select
          className="select"
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          aria-label="Kausi"
        >
          <option value="all">Kaikki kaudet</option>
          {seasons.map((yr) => (
            <option key={yr} value={String(yr)}>
              Kausi {yr}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={zoneId}
          onChange={(e) => setZoneId(e.target.value)}
          aria-label="Kasvatusalue"
        >
          <option value="all">Kaikki alueet</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Kategoria"
        >
          <option value="all">Kaikki kasvit</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Kasvuvaihe"
        >
          <option value="all">Kaikki vaiheet</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>
            {plants.length === 0
              ? "Puutarhassa ei ole vielä kasveja"
              : "Ei hakua vastaavia kasveja"}
          </h3>
          <p>
            {plants.length === 0
              ? canEdit
                ? "Lisää ensimmäinen chili, kurkku tai tomaatti ja aloita kasvupäiväkirja."
                : "Julkisia kasveja ei ole vielä lisätty nähtäväksi."
              : "Kokeile väljempiä suodattimia tai eri hakusanaa."}
          </p>
          {canEdit && plants.length === 0 && (
            <Link href="/kasvit/uusi" className="btn btn-primary">
              <Plus size={16} />
              <span>Lisää ensimmäinen kasvi</span>
            </Link>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((p) => {
            const ageDays = daysSince(p.plantedAt);
            const imageSrc = p.coverThumbPath
              ? `/api/uploads/${p.coverThumbPath}`
              : p.variety?.imageUrl || null;

            return (
              <Link
                key={p.id}
                href={`/kasvit/${p.slug}`}
                className={styles.plantCard}
              >
                <div className={styles.media}>
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={p.name}
                      className={styles.mediaImg}
                      loading="lazy"
                    />
                  ) : (
                    <div className={styles.placeholder}>
                      <Sprout size={42} strokeWidth={1.6} />
                    </div>
                  )}
                  <div className={styles.mediaTopBadges}>
                    <span className="badge badge-primary">
                      {STATUS_LABELS[p.status]}
                    </span>
                    {isAuthenticated && !p.isPublic && (
                      <span
                        className={styles.privateBadge}
                        title="Vain kirjautuneille"
                      >
                        <Lock size={13} />
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.cardBody}>
                  <div>
                    <div className={styles.plantTitle}>{p.name}</div>
                    {p.variety && (
                      <div className={styles.varietyLine}>
                        {p.variety.name}
                        {p.variety.scientificName ? (
                          <span> · <em>{p.variety.scientificName}</em></span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className={styles.metaRow}>
                    {p.zone && (
                      <span className="badge">
                        <MapPin size={11} />
                        {p.zone.name}
                      </span>
                    )}
                    {p.variety && (p.variety.shuMin != null || p.variety.shuMax != null) && (
                      <ScovilleMeter
                        shuMin={p.variety.shuMin}
                        shuMax={p.variety.shuMax}
                        compact
                      />
                    )}
                    {ageDays !== null && (
                      <span className={styles.daysMeta}>pv {ageDays}</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
