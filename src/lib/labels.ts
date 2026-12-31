import type {
  LogEventType,
  PlantStatus,
  UserRole,
  VarietyCategory,
  ZoneType,
  AlertCondition,
  SensorMetricType,
} from "@/db/schema";

export const CATEGORY_LABELS: Record<VarietyCategory, string> = {
  chili: "Chili",
  kurkku: "Kurkku",
  tomaatti: "Tomaatti",
  paprika: "Paprika",
  yrtti: "Yrtti",
  vihannes: "Vihannes",
  muu: "Muu",
};

export const STATUS_LABELS: Record<PlantStatus, string> = {
  planned: "Suunniteltu",
  germinating: "Itämässä",
  seedling: "Taimi",
  vegetative: "Kasvuvaihe",
  flowering: "Kukinta",
  fruiting: "Sato",
  overwintering: "Talvetus",
  archived: "Arkistoitu",
};

export const ACTIVE_STAGES: PlantStatus[] = [
  "planned",
  "germinating",
  "seedling",
  "vegetative",
  "flowering",
  "fruiting",
];

export const ZONE_TYPE_LABELS: Record<ZoneType, string> = {
  grow_tent: "Kasvatusteltta",
  indoor: "Sisätila / ikkuna",
  greenhouse: "Kasvihuone",
  balcony: "Parveke / terassi",
  outdoor: "Avomaa",
};

export const LOG_EVENT_LABELS: Record<LogEventType, string> = {
  note: "Muistiinpano",
  watering: "Kastelu",
  fertilizing: "Lannoitus",
  repotting: "Ruukunvaihto",
  pruning: "Latvonta / karsinta",
  zone_move: "Siirto alueelle",
  pest_treatment: "Tuholaistorjunta",
  flowering: "Kukinta",
  harvest: "Sadonkorjuu",
  measurement: "Mittaus",
  photo: "Kuva",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Ylläpitäjä",
  gardener: "Puutarhuri",
  viewer: "Katsoja",
};

export const ALERT_CONDITION_LABELS: Record<AlertCondition, string> = {
  gt: "Yli rajan (>)",
  lt: "Alle rajan (<)",
  offline_minutes: "Ei dataa (min)",
};

export const METRIC_TYPE_LABELS: Record<SensorMetricType, string> = {
  temperature: "Lämpötila",
  humidity: "Ilmankosteus",
  vpd: "VPD",
  soil_moisture: "Maankosteus",
  light: "Valo",
  co2: "CO₂",
  ec: "EC",
  ph: "pH",
  relay_state: "Rele / tila",
  power: "Teho",
  custom: "Muu anturi",
};

export function formatFinnishDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fi-FI", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).format(d);
}

export function formatFinnishDateTime(
  value: string | Date | null | undefined
): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fi-FI", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function daysSince(value: string | Date | null | undefined): number | null {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return null;
  const diffMs = Date.now() - d.getTime();
  return Math.max(0, Math.floor(diffMs / 86_400_000));
}

export function formatScoville(
  min?: number | null,
  max?: number | null
): string | null {
  if (min == null && max == null) return null;
  if (min === 0 && (max == null || max === 0)) return "0 SHU (mieto)";
  const fmt = (n: number) =>
    new Intl.NumberFormat("fi-FI").format(Math.round(n));
  if (min != null && max != null && min !== max) {
    return `${fmt(min)}–${fmt(max)} SHU`;
  }
  return `${fmt((min ?? max) as number)} SHU`;
}

export function formatRelativeTimeFi(
  value: string | Date | null | undefined
): string {
  if (!value) return "Ei vielä dataa";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Juuri nyt";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min sitten`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} t sitten`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay} pv sitten`;
}
