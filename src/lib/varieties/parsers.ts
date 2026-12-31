export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/å/g, "a")
    .replace(/ñ/g, "n")
    .replace(/é|è|ê|ë/g, "e")
    .replace(/á|à|â|ã/g, "a")
    .replace(/ó|ò|ô|õ/g, "o")
    .replace(/ú|ù|û|ü/g, "u")
    .replace(/í|ì|î|ï/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "kohde";
}

function parseLocalizedNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/\u00a0/g, " ");
  if (!cleaned) return null;

  // Handle "1.5 million" / "1,5 miljoonaa"
  const milMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)\s*(million|miljoona[a]?|milj\.?|m)$/i);
  if (milMatch) {
    const base = parseFloat(milMatch[1].replace(",", "."));
    return Number.isFinite(base) ? Math.round(base * 1_000_000) : null;
  }

  // Handle "100k" / "50 k"
  const kMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)\s*k$/i);
  if (kMatch) {
    const base = parseFloat(kMatch[1].replace(",", "."));
    return Number.isFinite(base) ? Math.round(base * 1_000) : null;
  }

  // Strip spaces and thousands separators (e.g., 1,500,000 or 100 000 or 100.000)
  const digitsOnly = cleaned.replace(/[ ,.\s]/g, "");
  if (!/^\d+$/.test(digitsOnly)) return null;
  const parsed = Number.parseInt(digitsOnly, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseScovilleRange(
  text: string
): { shuMin: number; shuMax: number } | null {
  if (!text) return null;

  const numToken =
    "(?:\\d{1,3}(?:[ ,.\u00a0]\\d{3})+|\\d+(?:[.,]\\d+)?\\s*(?:million|miljoona[a]?|milj\\.?)|\\d+k|\\d{2,7})";

  const rangePatterns = [
    new RegExp(
      `(${numToken})\\s*(?:[–—-]|to|–|-)\\s*(${numToken})\\s*(?:SHU|Scoville(?:\\s+heat\\s+units?|\\s+yksikköä|a|-asteikolla)?|scovillea)`,
      "i"
    ),
    new RegExp(
      `(?:Scoville|SHU)[^\\d]{0,30}(${numToken})\\s*(?:[–—-]|to|–)\\s*(${numToken})`,
      "i"
    ),
  ];

  for (const regex of rangePatterns) {
    const m = text.match(regex);
    if (m) {
      const a = parseLocalizedNumber(m[1]);
      const b = parseLocalizedNumber(m[2]);
      if (a !== null && b !== null && a <= 5_000_000 && b <= 5_000_000) {
        return { shuMin: Math.min(a, b), shuMax: Math.max(a, b) };
      }
    }
  }

  const singlePattern = new RegExp(
    `(${numToken})\\s*(?:SHU|Scoville\\s+heat\\s+units?|Scovillea?)`,
    "i"
  );
  const single = text.match(singlePattern);
  if (single) {
    const val = parseLocalizedNumber(single[1]);
    if (val !== null && val <= 5_000_000) {
      return { shuMin: val, shuMax: val };
    }
  }

  return null;
}

const KNOWN_SPECIES = [
  "Capsicum chinense",
  "Capsicum baccatum",
  "Capsicum annuum",
  "Capsicum frutescens",
  "Capsicum pubescens",
  "Cucumis sativus",
  "Solanum lycopersicum",
  "Cucurbita pepo",
  "Ocimum basilicum",
  "Coriandrum sativum",
  "Salvia rosmarinus",
  "Rosmarinus officinalis",
  "Thymus vulgaris",
  "Petroselinum crispum",
  "Allium schoenoprasum",
  "Fragaria × ananassa",
];

export function parseScientificName(text: string): string | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const species of KNOWN_SPECIES) {
    if (lower.includes(species.toLowerCase())) {
      return species;
    }
  }
  const match = text.match(
    /\b(Capsicum|Cucumis|Solanum|Cucurbita|Ocimum|Coriandrum|Mentha|Allium|Lactuca|Brassica|Phaseolus|Pisum)\s+([a-z]{3,})\b/
  );
  if (match) {
    return `${match[1]} ${match[2]}`;
  }
  return null;
}
