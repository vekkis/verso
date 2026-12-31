import type { SpeciesGroup, VarietyCategory } from "@/db/schema";

export interface SpeciesCultivationDefaults {
  speciesGroup: SpeciesGroup;
  category: VarietyCategory;
  scientificName: string | null;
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
}

export const SPECIES_DEFAULTS: Record<SpeciesGroup, SpeciesCultivationDefaults> = {
  capsicum_annuum: {
    speciesGroup: "capsicum_annuum",
    category: "chili",
    scientificName: "Capsicum annuum",
    germinationDaysMin: 5,
    germinationDaysMax: 14,
    germinationTempMinC: 24,
    germinationTempMaxC: 28,
    daysToHarvestMin: 70,
    daysToHarvestMax: 95,
    tempDayMinC: 20,
    tempDayMaxC: 26,
    tempNightMinC: 14,
    humidityMinPct: 45,
    humidityMaxPct: 65,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 8,
    wateringNotes: "Anna pintamullan kuivahtaa kevyesti kastelujen välillä.",
    fertilizingNotes: "Viikoittainen mieto lannoitus taimivaiheen jälkeen; kukinnan alkaessa fosforia ja kaliumia.",
    soilNotes: "Ilmava vihannes- tai taimimulta + 15 % perliittiä.",
  },
  capsicum_chinense: {
    speciesGroup: "capsicum_chinense",
    category: "chili",
    scientificName: "Capsicum chinense",
    germinationDaysMin: 10,
    germinationDaysMax: 24,
    germinationTempMinC: 26,
    germinationTempMaxC: 30,
    daysToHarvestMin: 100,
    daysToHarvestMax: 145,
    tempDayMinC: 22,
    tempDayMaxC: 29,
    tempNightMinC: 17,
    humidityMinPct: 55,
    humidityMaxPct: 75,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 12,
    wateringNotes: "Tasainen kosteus ilman seisovaa vettä. Käytä huoneenlämpöistä vettä.",
    fertilizingNotes: "Aloita miedosti; lisää kalsiumia/magnesiumia sekä kaliumia kukinnan aikana.",
    soilNotes: "Erittäin ilmava multa (esim. 75 % multa, 25 % perliittiä).",
  },
  capsicum_baccatum: {
    speciesGroup: "capsicum_baccatum",
    category: "chili",
    scientificName: "Capsicum baccatum",
    germinationDaysMin: 7,
    germinationDaysMax: 16,
    germinationTempMinC: 25,
    germinationTempMaxC: 28,
    daysToHarvestMin: 90,
    daysToHarvestMax: 125,
    tempDayMinC: 20,
    tempDayMaxC: 27,
    tempNightMinC: 14,
    humidityMinPct: 50,
    humidityMaxPct: 70,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 12,
    wateringNotes: "Kastele kun pintamulta on kuivahtanut 2–3 cm.",
    fertilizingNotes: "Tasapainoinen lannoite kasvuvaiheessa, kukinnasta kaliumpainotteinen chililannoite.",
    soilNotes: "Ravinteikas puutarha- tai chilimulta + perliittiä.",
  },
  capsicum_frutescens: {
    speciesGroup: "capsicum_frutescens",
    category: "chili",
    scientificName: "Capsicum frutescens",
    germinationDaysMin: 7,
    germinationDaysMax: 18,
    germinationTempMinC: 25,
    germinationTempMaxC: 29,
    daysToHarvestMin: 85,
    daysToHarvestMax: 115,
    tempDayMinC: 21,
    tempDayMaxC: 28,
    tempNightMinC: 16,
    humidityMinPct: 50,
    humidityMaxPct: 70,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 8,
    wateringNotes: "Pidä kasvualusta tasaisen kosteana, mutta ilmavana.",
    fertilizingNotes: "Maltillinen typpi, riittävä kalium ja kalsium hedelmien kehittyessä.",
    soilNotes: "Hyvin läpäisevä multa-perliittiseos.",
  },
  capsicum_pubescens: {
    speciesGroup: "capsicum_pubescens",
    category: "chili",
    scientificName: "Capsicum pubescens",
    germinationDaysMin: 12,
    germinationDaysMax: 28,
    germinationTempMinC: 24,
    germinationTempMaxC: 27,
    daysToHarvestMin: 110,
    daysToHarvestMax: 150,
    tempDayMinC: 18,
    tempDayMaxC: 24,
    tempNightMinC: 10,
    humidityMinPct: 55,
    humidityMaxPct: 75,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 20,
    wateringNotes: "Runsas kastelu suuren lehvästön vuoksi; viileämpi yö edistää hedelmöitymistä.",
    fertilizingNotes: "Säännöllinen lannoitus koko pitkän kauden ajan.",
    soilNotes: "Ravinteikas, ilmava multa isossa ruukussa.",
  },
  cucumber: {
    speciesGroup: "cucumber",
    category: "kurkku",
    scientificName: "Cucumis sativus",
    germinationDaysMin: 4,
    germinationDaysMax: 8,
    germinationTempMinC: 22,
    germinationTempMaxC: 28,
    daysToHarvestMin: 50,
    daysToHarvestMax: 65,
    tempDayMinC: 20,
    tempDayMaxC: 26,
    tempNightMinC: 16,
    humidityMinPct: 60,
    humidityMaxPct: 75,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 15,
    wateringNotes: "Säännöllinen, runsas kastelu haalealla vedellä; vältä kuivahtamista.",
    fertilizingNotes: "Erittäin ravinneahne — viikoittainen tai jatkuva mieto lannoitus.",
    soilNotes: "Humuspitoinen, lämmin ja kuohkea kasvihuonemulta.",
  },
  tomato: {
    speciesGroup: "tomato",
    category: "tomaatti",
    scientificName: "Solanum lycopersicum",
    germinationDaysMin: 5,
    germinationDaysMax: 10,
    germinationTempMinC: 21,
    germinationTempMaxC: 25,
    daysToHarvestMin: 60,
    daysToHarvestMax: 85,
    tempDayMinC: 20,
    tempDayMaxC: 25,
    tempNightMinC: 15,
    humidityMinPct: 55,
    humidityMaxPct: 70,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 15,
    wateringNotes: "Kastele runsaasti ja tasaisesti juurelle; vältä lehtien kastelua.",
    fertilizingNotes: "Runsaasti kaliumia ja kalsiumia latvamädän ehkäisemiseksi.",
    soilNotes: "Syvä, ravinteikas tomaattimulta.",
  },
  sweet_pepper: {
    speciesGroup: "sweet_pepper",
    category: "paprika",
    scientificName: "Capsicum annuum",
    germinationDaysMin: 7,
    germinationDaysMax: 15,
    germinationTempMinC: 25,
    germinationTempMaxC: 28,
    daysToHarvestMin: 75,
    daysToHarvestMax: 100,
    tempDayMinC: 21,
    tempDayMaxC: 26,
    tempNightMinC: 16,
    humidityMinPct: 50,
    humidityMaxPct: 70,
    lightHoursMin: 14,
    lightHoursMax: 16,
    potSizeLiters: 10,
    wateringNotes: "Tasainen kosteus koko hedelmänkasvun ajan.",
    fertilizingNotes: "Kalsiumin ja kaliumin riittävyys tärkeää.",
    soilNotes: "Ravinteikas, ilmava puutarhamulta.",
  },
  herb: {
    speciesGroup: "herb",
    category: "yrtti",
    scientificName: null,
    germinationDaysMin: 7,
    germinationDaysMax: 18,
    germinationTempMinC: 18,
    germinationTempMaxC: 24,
    daysToHarvestMin: 30,
    daysToHarvestMax: 60,
    tempDayMinC: 18,
    tempDayMaxC: 24,
    tempNightMinC: 12,
    humidityMinPct: 45,
    humidityMaxPct: 65,
    lightHoursMin: 12,
    lightHoursMax: 16,
    potSizeLiters: 3,
    wateringNotes: "Maltillinen kastelu pintamullan kuivahtaessa.",
    fertilizingNotes: "Kevyt typpipainotteinen yrttilannoitus 2–3 viikon välein.",
    soilNotes: "Kevyt yrtti- ja kylvömulta.",
  },
  vegetable: {
    speciesGroup: "vegetable",
    category: "vihannes",
    scientificName: null,
    germinationDaysMin: 5,
    germinationDaysMax: 12,
    germinationTempMinC: 18,
    germinationTempMaxC: 24,
    daysToHarvestMin: 55,
    daysToHarvestMax: 85,
    tempDayMinC: 18,
    tempDayMaxC: 25,
    tempNightMinC: 12,
    humidityMinPct: 50,
    humidityMaxPct: 70,
    lightHoursMin: 12,
    lightHoursMax: 16,
    potSizeLiters: 15,
    wateringNotes: "Tasainen kosteus kasvukauden aikana.",
    fertilizingNotes: "Ravinteikas komposti tai säännöllinen puutarhalannoite.",
    soilNotes: "Hyvin vettä läpäisevä puutarhamulta.",
  },
  other: {
    speciesGroup: "other",
    category: "muu",
    scientificName: null,
    germinationDaysMin: 7,
    germinationDaysMax: 21,
    germinationTempMinC: 20,
    germinationTempMaxC: 25,
    daysToHarvestMin: 60,
    daysToHarvestMax: 100,
    tempDayMinC: 18,
    tempDayMaxC: 25,
    tempNightMinC: 12,
    humidityMinPct: 45,
    humidityMaxPct: 70,
    lightHoursMin: 12,
    lightHoursMax: 16,
    potSizeLiters: 8,
    wateringNotes: "Säädä kastelua kasvualustan kosteuden mukaan.",
    fertilizingNotes: "Lannoita maltillisesti kasvun vauhduttua.",
    soilNotes: "Laadukas yleismulta.",
  },
};

export function detectSpeciesGroup(
  text: string,
  scientificName?: string | null
): SpeciesGroup {
  const combined = `${scientificName ?? ""} ${text}`.toLowerCase();

  if (combined.includes("capsicum chinense") || /habanero|reaper|scorpion|bhut|jolokia|naga|fatalii|scotch bonnet|7 pot|douglah|biquinho/.test(combined)) {
    return "capsicum_chinense";
  }
  if (combined.includes("capsicum baccatum") || /\baji\b|lemon drop|sugar rush|starfish|bishop/.test(combined)) {
    return "capsicum_baccatum";
  }
  if (combined.includes("capsicum pubescens") || /rocoto|manzano|locoto/.test(combined)) {
    return "capsicum_pubescens";
  }
  if (combined.includes("capsicum frutescens") || /tabasco|piri[- ]?piri|malagueta/.test(combined)) {
    return "capsicum_frutescens";
  }
  if (/sweet pepper|bell pepper|vihannespaprika|suippopaprika|paprika/.test(combined) && !/chili|hot pepper|tulinen/.test(combined)) {
    return "sweet_pepper";
  }
  if (combined.includes("capsicum annuum") || /capsicum|chili|chile|jalape|cayenne|serrano|poblano|padr[oó]n|shishito|scoville/.test(combined)) {
    return "capsicum_annuum";
  }
  if (combined.includes("cucumis sativus") || /kurkku|cucumber/.test(combined)) {
    return "cucumber";
  }
  if (combined.includes("solanum lycopersicum") || /tomaat|tomato/.test(combined)) {
    return "tomato";
  }
  if (/ocimum|basilika|basil|korianteri|cilantro|coriandrum|rosmariini|rosemary|timjami|thyme|minttu|mint|persilja|parsley|ruohosipuli|yrtti/.test(combined)) {
    return "herb";
  }
  if (/cucurbita|kesäkurpitsa|zucchini|kurpitsa|salaatti|pinaatti|herne|papu|retiisi|porkkana|kaali/.test(combined)) {
    return "vegetable";
  }
  return "other";
}
