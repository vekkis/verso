import type { SpeciesGroup, VarietyCategory, VarietySource } from "@/db/schema";
import { SPECIES_DEFAULTS, detectSpeciesGroup } from "./species-defaults";
import { parseScientificName, parseScovilleRange, slugify } from "./parsers";

export interface ExternalVarietyCandidate {
  slug: string;
  name: string;
  scientificName: string | null;
  category: VarietyCategory;
  speciesGroup: SpeciesGroup;
  summary: string | null;
  shuMin: number | null;
  shuMax: number | null;
  germinationDaysMin: number;
  germinationDaysMax: number;
  germinationTempMinC: number;
  germinationTempMaxC: number;
  daysToHarvestMin: number;
  daysToHarvestMax: number;
  tempDayMinC: number;
  tempDayMaxC: number;
  tempNightMinC: number;
  humidityMinPct: number;
  humidityMaxPct: number;
  lightHoursMin: number;
  lightHoursMax: number;
  potSizeLiters: number;
  wateringNotes: string;
  fertilizingNotes: string;
  soilNotes: string;
  source: VarietySource;
  sourceUrl: string | null;
  imageUrl: string | null;
  sourcesUsed: string[];
  estimatedFields: string[];
}

interface WikiResult {
  title: string;
  extract: string;
  url: string;
  imageUrl: string | null;
  lang: "fi" | "en";
}

const USER_AGENT = "VersoGardenApp/1.0 (https://github.com/vekkis/gardenerr)";

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWikipedia(
  lang: "fi" | "en",
  query: string
): Promise<WikiResult | null> {
  const searchUrl =
    `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=` +
    encodeURIComponent(query) +
    `&srlimit=3&format=json`;

  const searchData = await fetchJsonWithTimeout<{
    query?: { search?: Array<{ title: string; snippet?: string }> };
  }>(searchUrl);

  const hits = searchData?.query?.search ?? [];
  if (hits.length === 0) return null;

  // Prefer plant/pepper/vegetable-relevant titles if multiple hits exist
  const preferred =
    hits.find((h) =>
      /pepper|chili|chile|capsicum|kurkku|cucumber|tomaat|tomato|paprika|yrtti|plant|cultivar/i.test(
        `${h.title} ${h.snippet ?? ""}`
      )
    ) ?? hits[0];

  const summaryUrl =
    `https://${lang}.wikipedia.org/api/rest_v1/page/summary/` +
    encodeURIComponent(preferred.title.replace(/ /g, "_"));

  const summary = await fetchJsonWithTimeout<{
    title?: string;
    extract?: string;
    thumbnail?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
  }>(summaryUrl);

  if (!summary?.extract) return null;

  // Also fetch longer extract for better Scoville/scientific parsing
  const extractUrl =
    `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=false&explaintext=true&exchars=3500&titles=` +
    encodeURIComponent(preferred.title) +
    `&format=json`;
  const extractData = await fetchJsonWithTimeout<{
    query?: { pages?: Record<string, { extract?: string }> };
  }>(extractUrl);
  const pages = extractData?.query?.pages ?? {};
  const longExtract = Object.values(pages)[0]?.extract ?? summary.extract;

  return {
    title: summary.title ?? preferred.title,
    extract: `${summary.extract}\n${longExtract}`.slice(0, 4000),
    url:
      summary.content_urls?.desktop?.page ??
      `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(preferred.title.replace(/ /g, "_"))}`,
    imageUrl: summary.thumbnail?.source ?? null,
    lang,
  };
}

async function fetchWikidataTaxon(query: string): Promise<{
  scientificName: string | null;
  url: string | null;
}> {
  const searchUrl =
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=` +
    encodeURIComponent(query) +
    `&language=en&limit=3&format=json`;

  const search = await fetchJsonWithTimeout<{
    search?: Array<{ id: string; description?: string; concepturi?: string }>;
  }>(searchUrl);

  const entity = search?.search?.find((item) =>
    /pepper|chili|capsicum|plant|cultivar|taxon|species|tomato|cucumber|herb|vegetable/i.test(
      item.description ?? ""
    )
  ) ?? search?.search?.[0];

  if (!entity?.id) return { scientificName: null, url: null };

  const claimsUrl =
    `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=` +
    encodeURIComponent(entity.id) +
    `&property=P225&format=json`;

  const claims = await fetchJsonWithTimeout<{
    claims?: {
      P225?: Array<{ mainsnak?: { datavalue?: { value?: string } } }>;
    };
  }>(claimsUrl);

  const taxon = claims?.claims?.P225?.[0]?.mainsnak?.datavalue?.value ?? null;
  return {
    scientificName: taxon,
    url: entity.concepturi ?? `https://www.wikidata.org/wiki/${entity.id}`,
  };
}

async function fetchGbifSpecies(query: string): Promise<string | null> {
  const url =
    `https://api.gbif.org/v1/species/match?name=` +
    encodeURIComponent(query) +
    `&verbose=false`;
  const data = await fetchJsonWithTimeout<{
    scientificName?: string;
    species?: string;
    matchType?: string;
    rank?: string;
  }>(url);

  if (!data || data.matchType === "NONE") return null;
  if (data.species) return data.species;
  if (data.rank === "SPECIES" && data.scientificName) {
    return data.scientificName.split(" ").slice(0, 2).join(" ");
  }
  return null;
}

export async function lookupVarietyExternal(
  query: string
): Promise<ExternalVarietyCandidate | null> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) return null;

  const [fiWiki, enWiki, wikidata, gbifSpecies] = await Promise.all([
    fetchWikipedia("fi", cleanQuery),
    fetchWikipedia("en", `${cleanQuery} pepper`).then((r) =>
      r ? r : fetchWikipedia("en", cleanQuery)
    ),
    fetchWikidataTaxon(cleanQuery),
    fetchGbifSpecies(cleanQuery),
  ]);

  const sourcesUsed: string[] = [];
  if (fiWiki) sourcesUsed.push("Wikipedia (FI)");
  if (enWiki) sourcesUsed.push("Wikipedia (EN)");
  if (wikidata.scientificName) sourcesUsed.push("Wikidata");
  if (gbifSpecies) sourcesUsed.push("GBIF");

  const combinedText = [fiWiki?.extract, enWiki?.extract, cleanQuery]
    .filter(Boolean)
    .join("\n");

  const parsedScoville =
    parseScovilleRange(fiWiki?.extract ?? "") ??
    parseScovilleRange(enWiki?.extract ?? "") ??
    parseScovilleRange(combinedText);

  const scientificName =
    parseScientificName(fiWiki?.extract ?? "") ??
    parseScientificName(enWiki?.extract ?? "") ??
    wikidata.scientificName ??
    gbifSpecies ??
    null;

  const speciesGroup = detectSpeciesGroup(combinedText, scientificName);
  const defaults = SPECIES_DEFAULTS[speciesGroup];

  if (sourcesUsed.length === 0 && speciesGroup === "other") {
    return null;
  }

  const chosenWiki = fiWiki ?? enWiki;
  const rawSummary = chosenWiki?.extract.split("\n")[0]?.trim() ?? null;
  const summary = rawSummary
    ? rawSummary.length > 480
      ? `${rawSummary.slice(0, 477)}...`
      : rawSummary
    : `Lajiryhmään ${defaults.scientificName ?? speciesGroup} tunnistettu lajike. Tarkista ja täydennä kasvatusparametrit tarvittaessa.`;

  const source: VarietySource = fiWiki || enWiki
    ? "wikipedia"
    : wikidata.scientificName
      ? "wikidata"
      : gbifSpecies
        ? "gbif"
        : "manual";

  const estimatedFields = [
    "germinationDaysMin",
    "germinationDaysMax",
    "germinationTempMinC",
    "germinationTempMaxC",
    "daysToHarvestMin",
    "daysToHarvestMax",
    "tempDayMinC",
    "tempDayMaxC",
    "tempNightMinC",
    "humidityMinPct",
    "humidityMaxPct",
    "lightHoursMin",
    "lightHoursMax",
    "potSizeLiters",
    "wateringNotes",
    "fertilizingNotes",
    "soilNotes",
  ];
  if (!parsedScoville && defaults.category === "chili") {
    estimatedFields.push("shu");
  }

  const displayName = cleanQuery.charAt(0).toUpperCase() + cleanQuery.slice(1);

  return {
    slug: slugify(displayName),
    name: displayName,
    scientificName: scientificName ?? defaults.scientificName,
    category: defaults.category,
    speciesGroup,
    summary,
    shuMin: parsedScoville?.shuMin ?? null,
    shuMax: parsedScoville?.shuMax ?? null,
    germinationDaysMin: defaults.germinationDaysMin,
    germinationDaysMax: defaults.germinationDaysMax,
    germinationTempMinC: defaults.germinationTempMinC,
    germinationTempMaxC: defaults.germinationTempMaxC,
    daysToHarvestMin: defaults.daysToHarvestMin,
    daysToHarvestMax: defaults.daysToHarvestMax,
    tempDayMinC: defaults.tempDayMinC,
    tempDayMaxC: defaults.tempDayMaxC,
    tempNightMinC: defaults.tempNightMinC,
    humidityMinPct: defaults.humidityMinPct,
    humidityMaxPct: defaults.humidityMaxPct,
    lightHoursMin: defaults.lightHoursMin,
    lightHoursMax: defaults.lightHoursMax,
    potSizeLiters: defaults.potSizeLiters,
    wateringNotes: defaults.wateringNotes,
    fertilizingNotes: defaults.fertilizingNotes,
    soilNotes: defaults.soilNotes,
    source,
    sourceUrl: chosenWiki?.url ?? wikidata.url ?? null,
    imageUrl: fiWiki?.imageUrl ?? enWiki?.imageUrl ?? null,
    sourcesUsed:
      sourcesUsed.length > 0 ? sourcesUsed : ["Lajiryhmäoletus (paikallinen)"],
    estimatedFields,
  };
}
