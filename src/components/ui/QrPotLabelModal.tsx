"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Printer, X } from "lucide-react";
import { formatFinnishDate } from "@/lib/labels";
import { useToast } from "./ToastProvider";
import styles from "./QrPotLabelModal.module.css";

interface QrPotLabelModalProps {
  open: boolean;
  onClose: () => void;
  plantSlug: string;
  plantName: string;
  varietyName?: string | null;
  scientificName?: string | null;
  plantedAt?: string | null;
  seasonYear: number;
}

export function QrPotLabelModal({
  open,
  onClose,
  plantSlug,
  plantName,
  varietyName,
  scientificName,
  plantedAt,
  seasonYear,
}: QrPotLabelModalProps) {
  const { showToast } = useToast();
  const [svgMarkup, setSvgMarkup] = useState("");
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const targetUrl = `${origin}/kasvit/${plantSlug}`;
    setUrl(targetUrl);

    QRCode.toString(targetUrl, {
      type: "svg",
      margin: 1,
      color: { dark: "#1A2420", light: "#FFFFFF" },
    })
      .then((svg) => setSvgMarkup(svg))
      .catch(() => setSvgMarkup(""));
  }, [open, plantSlug]);

  if (!open) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast("Kasvin linkki kopioitu!", "success");
    } catch {
      showToast("Kopiointi ei onnistunut.", "error");
    }
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="QR-ruukkutarra"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal}>
        <div className={`${styles.header} no-print`}>
          <h2>QR-ruukkutarra</h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Sulje"
          >
            <X size={20} />
          </button>
        </div>

        <div className={`${styles.tagCard} print-label-only`}>
          <div
            className={styles.qrBox}
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
          <div className={styles.tagInfo}>
            <div className={styles.tagBrand}>Verso · Kausi {seasonYear}</div>
            <div className={styles.tagName}>{plantName}</div>
            {varietyName && <p className={styles.tagMeta}>{varietyName}</p>}
            {scientificName && (
              <p className={styles.tagMeta} style={{ fontStyle: "italic" }}>
                {scientificName}
              </p>
            )}
            {plantedAt && (
              <p className={styles.tagMeta}>
                Kylvetty {formatFinnishDate(plantedAt)}
              </p>
            )}
          </div>
        </div>

        <div className={`${styles.urlBox} no-print`}>{url}</div>

        <div className={`${styles.actions} no-print`}>
          <button type="button" className="btn btn-secondary" onClick={copyLink}>
            <Copy size={16} />
            <span>Kopioi linkki</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            <Printer size={16} />
            <span>Tulosta tarra</span>
          </button>
        </div>
      </div>
    </div>
  );
}
