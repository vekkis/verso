"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  ExternalLink,
  Lock,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  Sprout,
  Star,
  Trash2,
} from "lucide-react";
import type {
  LogEventType,
  PlantLogMetrics,
  PlantStatus,
  VarietyCategory,
} from "@/db/schema";
import {
  CATEGORY_LABELS,
  LOG_EVENT_LABELS,
  STATUS_LABELS,
  daysSince,
  formatFinnishDate,
  formatFinnishDateTime,
} from "@/lib/labels";
import { GrowthStageBar } from "@/components/ui/GrowthStageBar";
import { ScovilleMeter } from "@/components/ui/ScovilleMeter";
import { QuickLogSheet } from "@/components/ui/QuickLogSheet";
import { PhotoCompare } from "@/components/ui/PhotoCompare";
import { QrPotLabelModal } from "@/components/ui/QrPotLabelModal";
import { TelemetryChart } from "@/components/telemetry/TelemetryChart";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./PlantDetailClient.module.css";

interface PlantDetailData {
  id: string;
  slug: string;
  name: string;
  seasonYear: number;
  status: PlantStatus;
  plantedAt: string | null;
  germinatedAt: string | null;
  seedSource: string | null;
  substrate: string | null;
  potSizeLiters: number | null;
  fertilizerPlan: string | null;
  coverPhotoId: string | null;
  notes: string | null;
  isPublic: boolean;
  zone: {
    id: string;
    slug: string;
    name: string;
    isPublicTelemetry: boolean;
  } | null;
  variety: {
    id: string;
    name: string;
    scientificName: string | null;
    category: VarietyCategory;
    summary: string | null;
    shuMin: number | null;
    shuMax: number | null;
    germinationDaysMin: number | null;
    germinationDaysMax: number | null;
    germinationTempMinC: number | null;
    germinationTempMaxC: number | null;
    daysToHarvestMin: number | null;
    daysToHarvestMax: number | null;
    tempDayMinC: number | null;
    tempDayMaxC: number | null;
    tempNightMinC: number | null;
    humidityMinPct: number | null;
    humidityMaxPct: number | null;
    lightHoursMin: number | null;
    lightHoursMax: number | null;
    potSizeLiters: number | null;
    plantHeightCm: number | null;
    wateringNotes: string | null;
    fertilizingNotes: string | null;
    soilNotes: string | null;
    sourceUrl: string | null;
    imageUrl: string | null;
  } | null;
}

interface LogItem {
  id: string;
  eventType: LogEventType;
  occurredAt: string;
  title: string | null;
  body: string | null;
  metrics: PlantLogMetrics | null;
  isPublic: boolean;
  authorName: string | null;
}

interface PhotoItem {
  id: string;
  filePath: string;
  thumbPath: string;
  caption: string | null;
  takenAt: string;
  isPublic: boolean;
}

interface PlantDetailClientProps {
  plant: PlantDetailData;
  logs: LogItem[];
  photos: PhotoItem[];
  allZones: Array<{ id: string; name: string }>;
  canEdit: boolean;
  canSeeTelemetry: boolean;
  isAuthenticated: boolean;
  ownerUsername?: string | null;
}

type TabKey = "logs" | "photos" | "variety" | "conditions";

export function PlantDetailClient({
  plant,
  logs,
  photos,
  allZones,
  canEdit,
  canSeeTelemetry,
  isAuthenticated,
  ownerUsername,
}: PlantDetailClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [tab, setTab] = useState<TabKey>("logs");
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoCaption, setPhotoCaption] = useState("");
  const [busy, setBusy] = useState(false);

  // Edit state
  const [editName, setEditName] = useState(plant.name);
  const [editZoneId, setEditZoneId] = useState(plant.zone?.id ?? "");
  const [editStatus, setEditStatus] = useState<PlantStatus>(plant.status);
  const [editPot, setEditPot] = useState(
    plant.potSizeLiters ? String(plant.potSizeLiters) : ""
  );
  const [editSubstrate, setEditSubstrate] = useState(plant.substrate ?? "");
  const [editSeedSource, setEditSeedSource] = useState(plant.seedSource ?? "");
  const [editNotes, setEditNotes] = useState(plant.notes ?? "");
  const [editPublic, setEditPublic] = useState(plant.isPublic);

  const coverPhoto =
    photos.find((p) => p.id === plant.coverPhotoId) ?? photos[0] ?? null;
  const heroSrc = coverPhoto
    ? `/api/uploads/${coverPhoto.filePath}`
    : plant.variety?.imageUrl ?? null;

  const sownDays = daysSince(plant.plantedAt);
  const germDays = daysSince(plant.germinatedAt);

  const updateStage = async (next: PlantStatus) => {
    if (!canEdit || next === plant.status) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/plants/${plant.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, logTransition: true }),
      });
      if (!res.ok) throw new Error();
      showToast(`Vaihe päivitetty: ${STATUS_LABELS[next]}`, "success");
      router.refresh();
    } catch {
      showToast("Vaiheen päivitys epäonnistui.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/plants/${plant.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          zoneId: editZoneId || null,
          status: editStatus,
          potSizeLiters: editPot ? Number(editPot) : null,
          substrate: editSubstrate.trim() || null,
          seedSource: editSeedSource.trim() || null,
          notes: editNotes.trim() || null,
          isPublic: editPublic,
          logTransition: true,
        }),
      });
      if (!res.ok) throw new Error();
      showToast("Kasvin tiedot päivitetty!", "success");
      setEditing(false);
      router.refresh();
    } catch {
      showToast("Tallennus epäonnistui.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlant = async () => {
    if (
      !window.confirm(
        `Haluatko varmasti poistaa kasvin "${plant.name}" sekä kaikki sen lokit ja kuvat?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/plants/${plant.slug}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Kasvi poistettu.", "info");
      router.push("/");
      router.refresh();
    } else {
      showToast("Poisto epäonnistui.", "error");
    }
  };

  const handleUploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    const form = new FormData();
    form.append("photo", file);
    if (photoCaption.trim()) form.append("caption", photoCaption.trim());
    form.append("isPublic", String(plant.isPublic));
    try {
      const res = await fetch(`/api/plants/${plant.slug}/photos`, {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Kuvan lataus epäonnistui.", "error");
      } else {
        setPhotoCaption("");
        showToast("Kuva lisätty ja optimoitu WebP-muotoon!", "success");
        router.refresh();
      }
    } catch {
      showToast("Yhteysvirhe ladattaessa kuvaa.", "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSetCover = async (photoId: string) => {
    const res = await fetch(`/api/plants/${plant.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coverPhotoId: photoId, logTransition: false }),
    });
    if (res.ok) {
      showToast("Kansikuva vaihdettu!", "success");
      router.refresh();
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!window.confirm("Poistetaanko tämä kuva?")) return;
    const res = await fetch(
      `/api/plants/${plant.slug}/photos?photoId=${photoId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast("Kuva poistettu.", "info");
      router.refresh();
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!window.confirm("Poistetaanko tämä merkintä?")) return;
    const res = await fetch(`/api/plants/${plant.slug}/logs?logId=${logId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Merkintä poistettu.", "info");
      router.refresh();
    }
  };

  const renderMetricChips = (metrics: PlantLogMetrics | null) => {
    if (!metrics) return null;
    const chips: string[] = [];
    if (metrics.waterMl) chips.push(`Vesi: ${metrics.waterMl} ml`);
    if (metrics.fertilizerName) chips.push(`Lannoite: ${metrics.fertilizerName}`);
    if (metrics.fertilizerDose) chips.push(`Annos: ${metrics.fertilizerDose}`);
    if (metrics.heightCm) chips.push(`Korkeus: ${metrics.heightCm} cm`);
    if (metrics.harvestGrams) chips.push(`Sato: ${metrics.harvestGrams} g`);
    if (metrics.harvestCount) chips.push(`${metrics.harvestCount} kpl`);
    if (metrics.potSizeLiters) chips.push(`Ruukku: ${metrics.potSizeLiters} L`);
    if (chips.length === 0) return null;
    return (
      <div className={styles.metricsRow}>
        {chips.map((c) => (
          <span key={c} className="badge badge-moss font-mono">
            {c}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <Link
        href={ownerUsername ? `/${ownerUsername}` : "/"}
        className={`${styles.backLink} no-print`}
      >
        <ArrowLeft size={15} /> Takaisin puutarhaan
      </Link>

      {/* Hero Card */}
      <section className={styles.hero}>
        <div className={styles.heroMedia}>
          {heroSrc ? (
            <img src={heroSrc} alt={plant.name} className={styles.heroImg} />
          ) : (
            <Sprout size={58} strokeWidth={1.4} />
          )}
        </div>

        <div className={styles.heroBody}>
          <div className={styles.heroTop}>
            <div>
              <h1>{plant.name}</h1>
              {plant.variety && (
                <p className={styles.subtitle}>
                  {plant.variety.name}
                  {plant.variety.scientificName ? (
                    <>
                      {" "}
                      · <em>{plant.variety.scientificName}</em>
                    </>
                  ) : null}
                </p>
              )}
            </div>
            <div className={styles.badges}>
              <span className="badge badge-primary">
                Kausi {plant.seasonYear}
              </span>
              {plant.variety && (
                <span className="badge">
                  {CATEGORY_LABELS[plant.variety.category]}
                </span>
              )}
              {isAuthenticated && !plant.isPublic && (
                <span className="badge badge-ochre">
                  <Lock size={12} /> Yksityinen
                </span>
              )}
            </div>
          </div>

          {plant.variety &&
            (plant.variety.shuMin != null || plant.variety.shuMax != null) && (
              <ScovilleMeter
                shuMin={plant.variety.shuMin}
                shuMax={plant.variety.shuMax}
              />
            )}

          <GrowthStageBar
            status={plant.status}
            onSelect={canEdit ? updateStage : undefined}
            disabled={busy}
          />

          <div className={styles.quickStats}>
            <div>
              <div className={styles.statLabel}>Sijainti</div>
              <div className={styles.statVal} style={{ fontFamily: "var(--font-sans)" }}>
                {plant.zone ? (
                  <Link
                    href={`/alueet/${plant.zone.slug}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      color: "var(--primary)",
                    }}
                  >
                    <MapPin size={14} /> {plant.zone.name}
                  </Link>
                ) : (
                  "—"
                )}
              </div>
            </div>
            <div>
              <div className={styles.statLabel}>Kylvetty</div>
              <div className={styles.statVal}>
                {sownDays !== null ? `${sownDays} pv` : "—"}
              </div>
            </div>
            <div>
              <div className={styles.statLabel}>Itämisestä</div>
              <div className={styles.statVal}>
                {germDays !== null ? `${germDays} pv` : "—"}
              </div>
            </div>
            <div>
              <div className={styles.statLabel}>Ruukku</div>
              <div className={styles.statVal}>
                {plant.potSizeLiters ? `${plant.potSizeLiters} L` : "—"}
              </div>
            </div>
          </div>

          <div className={`${styles.actions} no-print`}>
            {canEdit && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setLogSheetOpen(true)}
                >
                  <Plus size={15} />
                  <span>Kirjaa merkintä</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditing((v) => !v)}
                >
                  <Pencil size={15} />
                  <span>Muokkaa</span>
                </button>
              </>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setQrOpen(true)}
            >
              <QrCode size={15} />
              <span>QR-tarra</span>
            </button>
            {canEdit && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleDeletePlant}
              >
                <Trash2 size={15} />
                <span>Poista</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Edit panel */}
      {editing && canEdit && (
        <form className={styles.panelBox} onSubmit={handleSaveEdit}>
          <h2>Muokkaa kasvin tietoja</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="edit-name">Nimi</label>
              <input
                id="edit-name"
                className="input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="edit-zone">Kasvatusalue (siirto lokitetaan)</label>
              <select
                id="edit-zone"
                className="select"
                value={editZoneId}
                onChange={(e) => setEditZoneId(e.target.value)}
              >
                <option value="">Ei aluetta</option>
                {allZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-status">Kasvuvaihe</label>
              <select
                id="edit-status"
                className="select"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as PlantStatus)}
              >
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-pot">Ruukku (L)</label>
              <input
                id="edit-pot"
                type="number"
                step={0.5}
                className="input"
                value={editPot}
                onChange={(e) => setEditPot(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-substrate">Kasvualusta</label>
              <input
                id="edit-substrate"
                className="input"
                value={editSubstrate}
                onChange={(e) => setEditSubstrate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-seed">Siemenlähde</label>
              <input
                id="edit-seed"
                className="input"
                value={editSeedSource}
                onChange={(e) => setEditSeedSource(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="edit-notes">Muistiinpanot</label>
            <textarea
              id="edit-notes"
              className="textarea"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
            />
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={editPublic}
              onChange={(e) => setEditPublic(e.target.checked)}
            />
            <span>Näkyy julkisessa puutarhanäkymässä</span>
          </label>
          <div className={styles.actions}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Tallenna muutokset
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditing(false)}
            >
              Peruuta
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className={`${styles.tabs} no-print`} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "logs"}
          className={`${styles.tabBtn} ${tab === "logs" ? styles.tabBtnActive : ""}`}
          onClick={() => setTab("logs")}
        >
          Kasvupäiväkirja ({logs.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "photos"}
          className={`${styles.tabBtn} ${tab === "photos" ? styles.tabBtnActive : ""}`}
          onClick={() => setTab("photos")}
        >
          Kuvat & vertailu ({photos.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "variety"}
          className={`${styles.tabBtn} ${tab === "variety" ? styles.tabBtnActive : ""}`}
          onClick={() => setTab("variety")}
        >
          Lajiketiedot & hoito
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "conditions"}
          className={`${styles.tabBtn} ${tab === "conditions" ? styles.tabBtnActive : ""}`}
          onClick={() => setTab("conditions")}
        >
          Olosuhteet
        </button>
      </div>

      {/* Tab: Logs */}
      {tab === "logs" && (
        <div className={styles.timeline}>
          {plant.notes && (
            <div className={styles.logCard}>
              <div className={styles.logHeader}>
                <span className="badge badge-primary">Kasvin muistiinpanot</span>
                {plant.seedSource && (
                  <span className={styles.logMeta}>
                    Siemenet: {plant.seedSource}
                  </span>
                )}
              </div>
              <p className={styles.logBody}>{plant.notes}</p>
            </div>
          )}

          {logs.length === 0 ? (
            <div className="empty-state">
              <h3>Ei vielä lokimerkintöjä</h3>
              <p>Lisää ensimmäinen kastelu-, mittaus- tai havaintomerkintä.</p>
            </div>
          ) : (
            logs.map((log) => (
              <article key={log.id} className={styles.logCard}>
                <div className={styles.logHeader}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span className="badge">
                      {LOG_EVENT_LABELS[log.eventType]}
                    </span>
                    <span className={styles.logMeta}>
                      {formatFinnishDateTime(log.occurredAt)}
                      {log.authorName ? ` · ${log.authorName}` : ""}
                    </span>
                    {isAuthenticated && !log.isPublic && (
                      <span className="badge badge-ochre">
                        <Lock size={11} /> Yksityinen
                      </span>
                    )}
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteLog(log.id)}
                      aria-label="Poista merkintä"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {log.title && <div className={styles.logTitle}>{log.title}</div>}
                {log.body && <p className={styles.logBody}>{log.body}</p>}
                {renderMetricChips(log.metrics)}
              </article>
            ))
          )}
        </div>
      )}

      {/* Tab: Photos & Compare */}
      {tab === "photos" && (
        <div className={styles.container}>
          {canEdit && (
            <div className={styles.panelBox}>
              <h3>Lisää uusi kasvukuva</h3>
              <div className="form-grid" style={{ alignItems: "end" }}>
                <div className="field">
                  <label htmlFor="photo-caption">Kuvateksti (valinnainen)</label>
                  <input
                    id="photo-caption"
                    className="input"
                    placeholder="esim. Ensimmäiset nuput näkyvissä"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                  />
                </div>
                <div>
                  <label className="btn btn-primary" style={{ width: "100%" }}>
                    <Camera size={16} />
                    <span>
                      {uploadingPhoto ? "Käsitellään..." : "Ota tai valitse kuva"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      disabled={uploadingPhoto}
                      onChange={(e) => handleUploadPhoto(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
              <p className="field-hint" style={{ margin: 0 }}>
                Kuvat käännetään automaattisesti ja optimoidaan palvelimella
                WebP-muotoon (täysikuva + pikkukuva).
              </p>
            </div>
          )}

          {photos.length === 0 ? (
            <div className="empty-state">
              <h3>Ei vielä kuvia</h3>
              <p>Ota kuvia kasvun eri vaiheista seurataksesi kehitystä.</p>
            </div>
          ) : (
            <>
              <div className={styles.galleryGrid}>
                {photos.map((photo) => {
                  const isCover = photo.id === plant.coverPhotoId;
                  return (
                    <div key={photo.id} className={styles.photoCard}>
                      <a
                        href={`/api/uploads/${photo.filePath}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <img
                          src={`/api/uploads/${photo.thumbPath}`}
                          alt={photo.caption || plant.name}
                          className={styles.photoThumb}
                          loading="lazy"
                        />
                      </a>
                      <div className={styles.photoCaptionBox}>
                        <div style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                          {photo.caption || "Kasvukuva"}
                        </div>
                        <div className="field-hint">
                          {formatFinnishDate(photo.takenAt)}
                        </div>
                        {canEdit && (
                          <div style={{ display: "flex", gap: 6, marginTop: "auto" }}>
                            {!isCover ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleSetCover(photo.id)}
                              >
                                <Star size={13} /> Kansikuvaksi
                              </button>
                            ) : (
                              <span className="badge badge-primary">Kansikuva</span>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDeletePhoto(photo.id)}
                              aria-label="Poista kuva"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.panelBox}>
                <h3>Ennen / jälkeen -vertailu</h3>
                <PhotoCompare photos={photos} />
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab: Variety specs */}
      {tab === "variety" && (
        <div className={styles.panelBox}>
          {!plant.variety ? (
            <div className="empty-state">
              <h3>Ei linkitettyä lajiketta</h3>
              <p>Tälle kasville ei ole vielä yhdistetty lajikekirjaston perustietoja.</p>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <h2>{plant.variety.name}</h2>
                  {plant.variety.scientificName && (
                    <p className="muted" style={{ margin: "4px 0 0", fontStyle: "italic" }}>
                      {plant.variety.scientificName}
                    </p>
                  )}
                </div>
                {plant.variety.sourceUrl && (
                  <a
                    href={plant.variety.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <ExternalLink size={14} /> Lähde
                  </a>
                )}
              </div>

              {plant.variety.summary && (
                <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
                  {plant.variety.summary}
                </p>
              )}

              <div className={styles.specGrid}>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Idätysaika</div>
                  <div className={styles.specValue}>
                    {plant.variety.germinationDaysMin ?? "—"}–
                    {plant.variety.germinationDaysMax ?? "—"} pv
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Idätyslämpötila</div>
                  <div className={styles.specValue}>
                    {plant.variety.germinationTempMinC ?? "—"}–
                    {plant.variety.germinationTempMaxC ?? "—"} °C
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Aika satoon</div>
                  <div className={styles.specValue}>
                    {plant.variety.daysToHarvestMin ?? "—"}–
                    {plant.variety.daysToHarvestMax ?? "—"} pv
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Päivä- / yölämpötila</div>
                  <div className={styles.specValue}>
                    {plant.variety.tempDayMinC ?? "—"}–
                    {plant.variety.tempDayMaxC ?? "—"} °C /{" "}
                    {plant.variety.tempNightMinC ?? "—"} °C
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Ilmankosteus</div>
                  <div className={styles.specValue}>
                    {plant.variety.humidityMinPct ?? "—"}–
                    {plant.variety.humidityMaxPct ?? "—"} %
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Valon tarve</div>
                  <div className={styles.specValue}>
                    {plant.variety.lightHoursMin ?? "—"}–
                    {plant.variety.lightHoursMax ?? "—"} h / vrk
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Ruukun koko (suositus)</div>
                  <div className={styles.specValue}>
                    {plant.variety.potSizeLiters
                      ? `${plant.variety.potSizeLiters} L`
                      : "—"}
                  </div>
                </div>
                <div className={styles.specItem}>
                  <div className={styles.specLabel}>Tyypillinen korkeus</div>
                  <div className={styles.specValue}>
                    {plant.variety.plantHeightCm
                      ? `~${plant.variety.plantHeightCm} cm`
                      : "—"}
                  </div>
                </div>
              </div>

              {plant.variety.wateringNotes && (
                <div>
                  <h3>Kastelu</h3>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    {plant.variety.wateringNotes}
                  </p>
                </div>
              )}
              {plant.variety.fertilizingNotes && (
                <div>
                  <h3>Lannoitus</h3>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    {plant.variety.fertilizingNotes}
                  </p>
                </div>
              )}
              {plant.variety.soilNotes && (
                <div>
                  <h3>Kasvualusta</h3>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    {plant.variety.soilNotes}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab: Conditions */}
      {tab === "conditions" && (
        <div className={styles.container}>
          {!plant.zone ? (
            <div className="empty-state">
              <h3>Kasvilla ei ole vielä kasvatusaluetta</h3>
              <p>Aseta alue (esim. Kasvatusteltta), jotta olosuhdekäppyrät näkyvät tässä.</p>
            </div>
          ) : !canSeeTelemetry ? (
            <div className="empty-state">
              <h3>Olosuhdetiedot ovat yksityisiä</h3>
              <p>Kirjaudu sisään nähdäksesi alueen {plant.zone.name} anturikäppyrät.</p>
            </div>
          ) : (
            <TelemetryChart zoneId={plant.zone.id} initialRange="24h" />
          )}
        </div>
      )}

      {canEdit && (
        <QuickLogSheet
          open={logSheetOpen}
          onClose={() => setLogSheetOpen(false)}
          plants={[{ id: plant.id, slug: plant.slug, name: plant.name }]}
          defaultPlantSlug={plant.slug}
        />
      )}

      <QrPotLabelModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        plantSlug={plant.slug}
        plantName={plant.name}
        varietyName={plant.variety?.name}
        scientificName={plant.variety?.scientificName}
        plantedAt={plant.plantedAt}
        seasonYear={plant.seasonYear}
      />
    </div>
  );
}
