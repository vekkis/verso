import React from "react";
import { Flame } from "lucide-react";
import { formatScoville } from "@/lib/labels";

interface ScovilleMeterProps {
  shuMin?: number | null;
  shuMax?: number | null;
  compact?: boolean;
}

function heatLevel(maxShu: number): { level: number; label: string } {
  if (maxShu <= 0) return { level: 0, label: "Mieto (0 SHU)" };
  if (maxShu < 5000) return { level: 1, label: "Mieto" };
  if (maxShu < 30000) return { level: 2, label: "Keskivahva" };
  if (maxShu < 100000) return { level: 3, label: "Tulinen" };
  if (maxShu < 450000) return { level: 4, label: "Erittäin tulinen" };
  return { level: 5, label: "Superchili" };
}

export function ScovilleMeter({
  shuMin,
  shuMax,
  compact = false,
}: ScovilleMeterProps) {
  const formatted = formatScoville(shuMin, shuMax);
  if (!formatted) return null;

  const refVal = shuMax ?? shuMin ?? 0;
  const info = heatLevel(refVal);

  if (compact) {
    return (
      <span
        className={info.level >= 3 ? "badge badge-chili" : "badge badge-ochre"}
        title={formatted}
      >
        <Flame size={12} />
        <span className="font-mono">
          {refVal === 0
            ? "0 SHU"
            : refVal >= 1_000_000
              ? `${(refVal / 1_000_000).toFixed(1)}M`
              : refVal >= 1_000
                ? `${Math.round(refVal / 1_000)}k`
                : refVal}
        </span>
      </span>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontWeight: 600,
            fontSize: "0.86rem",
            color: info.level >= 3 ? "var(--chili)" : "var(--ochre)",
          }}
        >
          <Flame size={15} />
          {info.label}
        </span>
        <span className="font-mono" style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
          {formatted}
        </span>
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 99,
              background:
                i <= info.level
                  ? i >= 4
                    ? "var(--chili)"
                    : "var(--ochre)"
                  : "var(--bg-subtle)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
