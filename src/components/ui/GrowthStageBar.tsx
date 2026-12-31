import React from "react";
import type { PlantStatus } from "@/db/schema";
import { ACTIVE_STAGES, STATUS_LABELS } from "@/lib/labels";

interface GrowthStageBarProps {
  status: PlantStatus;
  onSelect?: (next: PlantStatus) => void;
  disabled?: boolean;
}

export function GrowthStageBar({
  status,
  onSelect,
  disabled = false,
}: GrowthStageBarProps) {
  const currentIndex = ACTIVE_STAGES.indexOf(status);

  return (
    <div style={{ width: "100%", overflowX: "auto", paddingBottom: 4 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          minWidth: 420,
        }}
      >
        {ACTIVE_STAGES.map((stage, idx) => {
          const isCurrent = stage === status;
          const isDone = currentIndex >= 0 && idx < currentIndex;
          const interactive = Boolean(onSelect && !disabled);

          return (
            <React.Fragment key={stage}>
              <button
                type="button"
                disabled={!interactive}
                onClick={() => onSelect?.(stage)}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  background: "none",
                  border: "none",
                  padding: "6px 2px",
                  cursor: interactive ? "pointer" : "default",
                  opacity: currentIndex === -1 && !isCurrent ? 0.65 : 1,
                }}
                title={
                  interactive
                    ? `Vaihda vaiheeksi: ${STATUS_LABELS[stage]}`
                    : STATUS_LABELS[stage]
                }
              >
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: "50%",
                    background: isCurrent
                      ? "var(--primary)"
                      : isDone
                        ? "var(--moss)"
                        : "var(--bg-subtle)",
                    border: isCurrent
                      ? "3px solid var(--primary-soft)"
                      : isDone
                        ? "1px solid var(--moss)"
                        : "1px solid var(--border-strong)",
                    transition: "all 150ms ease",
                  }}
                />
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: isCurrent ? 700 : 500,
                    color: isCurrent
                      ? "var(--primary)"
                      : isDone
                        ? "var(--ink-secondary)"
                        : "var(--ink-muted)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {STATUS_LABELS[stage]}
                </span>
              </button>
              {idx < ACTIVE_STAGES.length - 1 && (
                <div
                  style={{
                    height: 2,
                    width: 18,
                    marginBottom: 20,
                    borderRadius: 2,
                    background:
                      currentIndex > idx ? "var(--moss)" : "var(--border)",
                  }}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
      {(status === "overwintering" || status === "archived") && (
        <div style={{ marginTop: 6 }}>
          <span className="badge badge-ochre">
            Nykyinen tila: {STATUS_LABELS[status]}
          </span>
        </div>
      )}
    </div>
  );
}
