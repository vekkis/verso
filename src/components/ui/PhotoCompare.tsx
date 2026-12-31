"use client";

import React, { useState } from "react";
import { formatFinnishDate } from "@/lib/labels";
import styles from "./PhotoCompare.module.css";

export interface ComparePhotoItem {
  id: string;
  filePath: string;
  thumbPath: string;
  caption: string | null;
  takenAt: string;
}

export function PhotoCompare({ photos }: { photos: ComparePhotoItem[] }) {
  const sorted = [...photos].sort(
    (a, b) => new Date(a.takenAt).getTime() - new Date(b.takenAt).getTime()
  );

  const [beforeId, setBeforeId] = useState(sorted[0]?.id ?? "");
  const [afterId, setAfterId] = useState(sorted[sorted.length - 1]?.id ?? "");
  const [pct, setPct] = useState(50);

  if (sorted.length < 2) {
    return (
      <div className="empty-state">
        <h3>Lisää vähintään 2 kuvaa vertailuun</h3>
        <p>
          Kun kasvista on eri päivien kuvia, voit vertailla kasvua liukusäätimellä.
        </p>
      </div>
    );
  }

  const before = sorted.find((p) => p.id === beforeId) ?? sorted[0];
  const after =
    sorted.find((p) => p.id === afterId) ?? sorted[sorted.length - 1];

  return (
    <div className={styles.wrapper}>
      <div className={styles.selectors}>
        <div className="field">
          <label htmlFor="compare-before">Ennen</label>
          <select
            id="compare-before"
            className="select"
            value={before.id}
            onChange={(e) => setBeforeId(e.target.value)}
          >
            {sorted.map((p) => (
              <option key={p.id} value={p.id}>
                {formatFinnishDate(p.takenAt)}
                {p.caption ? ` — ${p.caption}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="compare-after">Jälkeen</label>
          <select
            id="compare-after"
            className="select"
            value={after.id}
            onChange={(e) => setAfterId(e.target.value)}
          >
            {sorted.map((p) => (
              <option key={p.id} value={p.id}>
                {formatFinnishDate(p.takenAt)}
                {p.caption ? ` — ${p.caption}` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.stage}>
        <img
          src={`/api/uploads/${after.filePath}`}
          alt={after.caption || "Jälkeen"}
          className={styles.imgBase}
        />
        <img
          src={`/api/uploads/${before.filePath}`}
          alt={before.caption || "Ennen"}
          className={styles.imgOverlay}
          style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
        />
        <div className={styles.divider} style={{ left: `${pct}%` }}>
          <span className={styles.knob}>⇄</span>
        </div>
        <span className={`${styles.labelTag} ${styles.labelLeft}`}>
          Ennen · {formatFinnishDate(before.takenAt)}
        </span>
        <span className={`${styles.labelTag} ${styles.labelRight}`}>
          Jälkeen · {formatFinnishDate(after.takenAt)}
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        onChange={(e) => setPct(Number(e.target.value))}
        className={styles.rangeInput}
        aria-label="Vertaile ennen ja jälkeen -kuvia"
      />
    </div>
  );
}
