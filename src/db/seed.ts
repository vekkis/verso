import { count } from "drizzle-orm";
import { getDb, closeDb, schema } from "./index";
import { SEED_VARIETIES } from "../data/seed-varieties";

const DEFAULT_ZONES = [
  {
    slug: "kasvatusteltta-80x80",
    name: "Kasvatusteltta 80×80",
    zoneType: "grow_tent" as const,
    description:
      "Sisäkasvatusteltta chilien ja taimien esikasvatukseen sekä ESP32/Raspi-automaation seurantaan.",
    dimensionsCm: "80 × 80 × 180 cm",
    lightingSpec: "LED 150–240 W täysspektri (14–16 h / vrk)",
    targetTempMinC: 22,
    targetTempMaxC: 28,
    targetHumidityMinPct: 50,
    targetHumidityMaxPct: 70,
    targetVpdMinKpa: 0.8,
    targetVpdMaxKpa: 1.3,
    isPublic: true,
    isPublicTelemetry: true,
    sortOrder: 1,
  },
  {
    slug: "etelaikkuna",
    name: "Eteläikkuna",
    zoneType: "indoor" as const,
    description: "Valoisa ikkunalauta pienemmille chileille ja yrteille.",
    targetTempMinC: 19,
    targetTempMaxC: 25,
    targetHumidityMinPct: 35,
    targetHumidityMaxPct: 60,
    isPublic: true,
    isPublicTelemetry: false,
    sortOrder: 2,
  },
  {
    slug: "kasvihuone",
    name: "Kasvihuone",
    zoneType: "greenhouse" as const,
    description: "Kesäkauden kasvihuone kurkuille, tomaateille ja kookkaille chileille.",
    targetTempMinC: 18,
    targetTempMaxC: 28,
    targetHumidityMinPct: 55,
    targetHumidityMaxPct: 75,
    targetVpdMinKpa: 0.8,
    targetVpdMaxKpa: 1.4,
    isPublic: true,
    isPublicTelemetry: true,
    sortOrder: 3,
  },
  {
    slug: "avomaa",
    name: "Avomaa & terassi",
    zoneType: "outdoor" as const,
    description: "Ulkokausi ruukuissa ja kasvulavoissa kesän lämpimimpinä kuukausina.",
    targetTempMinC: 12,
    targetTempMaxC: 28,
    isPublic: true,
    isPublicTelemetry: false,
    sortOrder: 4,
  },
];

async function main() {
  const db = getDb();

  let insertedVarieties = 0;
  for (const v of SEED_VARIETIES) {
    const res = await db
      .insert(schema.varieties)
      .values({
        slug: v.slug,
        name: v.name,
        aliases: v.aliases ?? [],
        scientificName: v.scientificName,
        category: v.category,
        speciesGroup: v.speciesGroup,
        summary: v.summary,
        shuMin: v.shuMin ?? null,
        shuMax: v.shuMax ?? null,
        germinationDaysMin: v.germinationDaysMin,
        germinationDaysMax: v.germinationDaysMax,
        germinationTempMinC: v.germinationTempMinC,
        germinationTempMaxC: v.germinationTempMaxC,
        daysToHarvestMin: v.daysToHarvestMin,
        daysToHarvestMax: v.daysToHarvestMax,
        tempDayMinC: v.tempDayMinC,
        tempDayMaxC: v.tempDayMaxC,
        tempNightMinC: v.tempNightMinC,
        humidityMinPct: v.humidityMinPct,
        humidityMaxPct: v.humidityMaxPct,
        lightHoursMin: v.lightHoursMin,
        lightHoursMax: v.lightHoursMax,
        potSizeLiters: v.potSizeLiters,
        plantHeightCm: v.plantHeightCm,
        wateringNotes: v.wateringNotes,
        fertilizingNotes: v.fertilizingNotes,
        soilNotes: v.soilNotes,
        source: v.source ?? "builtin",
        sourceUrl: v.sourceUrl ?? null,
      })
      .onConflictDoNothing({ target: schema.varieties.slug })
      .returning({ id: schema.varieties.id });

    if (res.length > 0) insertedVarieties += 1;
  }

  console.log(
    `[verso:seed] Lajikkeita tarkistettu ${SEED_VARIETIES.length}, uusia lisätty ${insertedVarieties}.`
  );

  const [{ value: existingZones }] = await db
    .select({ value: count() })
    .from(schema.zones);

  if (existingZones === 0) {
    await db
      .insert(schema.zones)
      .values(DEFAULT_ZONES)
      .onConflictDoNothing({ target: schema.zones.slug });
    console.log(
      `[verso:seed] Lisätty ${DEFAULT_ZONES.length} oletuskasvatusaluetta.`
    );
  } else {
    console.log(
      `[verso:seed] Kasvatusalueita on jo ${existingZones} kpl — ei kosketa.`
    );
  }
}

main()
  .catch((err) => {
    console.error("[verso:seed] Virhe seedauksessa:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
