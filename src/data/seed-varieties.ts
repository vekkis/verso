import type {
  VarietyCategory,
  SpeciesGroup,
  VarietySource,
} from "@/db/schema";

export interface SeedVariety {
  slug: string;
  name: string;
  aliases?: string[];
  scientificName: string;
  category: VarietyCategory;
  speciesGroup: SpeciesGroup;
  summary: string;
  shuMin?: number;
  shuMax?: number;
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
  plantHeightCm: number;
  wateringNotes: string;
  fertilizingNotes: string;
  soilNotes: string;
  source?: VarietySource;
  sourceUrl?: string;
}

const baccatumDefaults = {
  scientificName: "Capsicum baccatum",
  category: "chili" as const,
  speciesGroup: "capsicum_baccatum" as const,
  germinationDaysMin: 7,
  germinationDaysMax: 16,
  germinationTempMinC: 25,
  germinationTempMaxC: 28,
  daysToHarvestMin: 90,
  daysToHarvestMax: 120,
  tempDayMinC: 20,
  tempDayMaxC: 27,
  tempNightMinC: 14,
  humidityMinPct: 50,
  humidityMaxPct: 70,
  lightHoursMin: 14,
  lightHoursMax: 16,
  potSizeLiters: 12,
  wateringNotes: "Kastele kun pintamulta on kuivahtanut 2–3 cm. Kestää pientä kuivahtamista kukinnan aikana.",
  fertilizingNotes: "Tasapainoinen lannoite kasvuvaiheessa, kukinnasta lähtien kalium- ja fosforipainotteinen chililannoite.",
  soilNotes: "Ilmava, ravinteikas puutarha- tai chilimulta + 15–20 % perliittiä.",
};

const chinenseDefaults = {
  scientificName: "Capsicum chinense",
  category: "chili" as const,
  speciesGroup: "capsicum_chinense" as const,
  germinationDaysMin: 10,
  germinationDaysMax: 24,
  germinationTempMinC: 26,
  germinationTempMaxC: 30,
  daysToHarvestMin: 100,
  daysToHarvestMax: 140,
  tempDayMinC: 22,
  tempDayMaxC: 29,
  tempNightMinC: 17,
  humidityMinPct: 55,
  humidityMaxPct: 75,
  lightHoursMin: 14,
  lightHoursMax: 16,
  potSizeLiters: 12,
  wateringNotes: "Tasainen kosteus ilman seisovaa vettä. Vältä kylmää kasteluvettä.",
  fertilizingNotes: "Aloita miedosti taimivaiheessa; lisää typpeä maltilla ja painota kalsiumia/magnesiumia sekä kaliumia sadon aikana.",
  soilNotes: "Erittäin ilmava multa (esim. 75 % turve/multa, 25 % perliittiä tai kookoskuitua).",
};

const annuumDefaults = {
  scientificName: "Capsicum annuum",
  category: "chili" as const,
  speciesGroup: "capsicum_annuum" as const,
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
  fertilizingNotes: "Viikoittainen mieto kastelulannoitus taimivaiheen jälkeen; kukinnan alkaessa fosforia ja kaliumia.",
  soilNotes: "Peruslaatuinen, hyvin vettä läpäisevä vihannes- tai taimimulta perliitillä kevennettynä.",
};

const frutescensDefaults = {
  scientificName: "Capsicum frutescens",
  category: "chili" as const,
  speciesGroup: "capsicum_frutescens" as const,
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
  wateringNotes: "Pidä kasvualusta tasaisen kosteana, mutta ei märkänä.",
  fertilizingNotes: "Maltillinen typpi, riittävä kalium ja kalsium hedelmien kehittyessä.",
  soilNotes: "Hyvin läpäisevä multa-perliittiseos.",
};

const pubescensDefaults = {
  scientificName: "Capsicum pubescens",
  category: "chili" as const,
  speciesGroup: "capsicum_pubescens" as const,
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
  wateringNotes: "Janoisempi kuin muut chilit ison lehvästön vuoksi; viileämpi yölämpö edistää hedelmöntuottoa.",
  fertilizingNotes: "Säännöllinen lannoitus koko pitkän kauden ajan; kaipaa runsaasti ravinteita.",
  soilNotes: "Ravinteikas, ilmava multa suuressa ruukussa ja tukeva kasvutuki.",
};

const cucumberDefaults = {
  scientificName: "Cucumis sativus",
  category: "kurkku" as const,
  speciesGroup: "cucumber" as const,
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
  wateringNotes: "Säännöllinen, runsas kastelu haalealla vedellä; vältä kuivahtamista (kitkeröityminen).",
  fertilizingNotes: "Erittäin ravinneahne — lannoita viikoittain tai laimealla seoksella joka kastelulla.",
  soilNotes: "Humuspitoinen, lämmin ja kuohkea kasvihuonemulta.",
};

const tomatoDefaults = {
  scientificName: "Solanum lycopersicum",
  category: "tomaatti" as const,
  speciesGroup: "tomato" as const,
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
  wateringNotes: "Kastele runsaasti mutta tasaisesti juurelle; vältä lehtien kastelua.",
  fertilizingNotes: "Runsaasti kaliumia ja kalsiumia (ehkäisee latvamätää).",
  soilNotes: "Syvä, ravinteikas tomaattimulta.",
};

const sweetPepperDefaults = {
  scientificName: "Capsicum annuum",
  category: "paprika" as const,
  speciesGroup: "sweet_pepper" as const,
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
  fertilizingNotes: "Kalsiumin riittävyys tärkeää paksuihin hedelmäseiniin.",
  soilNotes: "Ravinteikas, ilmava puutarha- tai vihannesmulta.",
};

const herbDefaults = {
  category: "yrtti" as const,
  speciesGroup: "herb" as const,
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
};

export const SEED_VARIETIES: SeedVariety[] = [
  // --- Chilit: Capsicum baccatum ---
  {
    ...baccatumDefaults,
    slug: "aji-cristal",
    name: "Aji Cristal",
    aliases: ["Cristal", "Aji Crystal"],
    summary:
      "Chileläinen suosikkilajike, joka tuottaa runsaan sadon rapsakoita, hedelmäisen sitruksisia hedelmiä. Varma valinta Suomen kesään ja kasvatustelttaan.",
    shuMin: 30000,
    shuMax: 50000,
    plantHeightCm: 130,
    sourceUrl: "https://en.wikipedia.org/wiki/Aji_cristal",
  },
  {
    ...baccatumDefaults,
    slug: "aji-fantasy",
    name: "Aji Fantasy",
    aliases: ["Fantasy", "Fatalii Aji Fantasy"],
    summary:
      "Suomessa jalostettu kellomainen baccatum-chili. Pehmeä, makean hedelmäinen maku ja miellyttävä, maltillinen tulisuus.",
    shuMin: 10000,
    shuMax: 30000,
    plantHeightCm: 120,
  },
  {
    ...baccatumDefaults,
    slug: "lemon-drop",
    name: "Lemon Drop",
    aliases: ["Aji Limon", "Hot Lemon", "Kellonchili"],
    summary:
      "Perulainen klassikko, jolla on raikas sitruunainen aromi ja kirkkaankeltaiset hedelmät. Erittäin satoisa ja sopii kuivatukseen.",
    shuMin: 15000,
    shuMax: 30000,
    plantHeightCm: 110,
    sourceUrl: "https://en.wikipedia.org/wiki/Lemon_drop_pepper",
  },
  {
    ...baccatumDefaults,
    slug: "sugar-rush-peach",
    name: "Sugar Rush Peach",
    aliases: ["SRP", "Sugar Rush"],
    summary:
      "Persikanvärinen, poikkeuksellisen makea ja hedelmäinen chili. Kypsyminen vaatii kärsivällisyyttä, joten aikainen sisäkasvatus teltassa kannattaa.",
    shuMin: 50000,
    shuMax: 150000,
    daysToHarvestMin: 110,
    daysToHarvestMax: 145,
    plantHeightCm: 140,
  },
  {
    ...baccatumDefaults,
    slug: "brazilian-starfish",
    name: "Brazilian Starfish",
    aliases: ["Starfish"],
    summary:
      "Tähdenmuotoiset punaiset hedelmät, joissa on omenainen makeus ja mukava polte. Kasvaa korkeaksi ja vaatii hyvän tuennan.",
    shuMin: 10000,
    shuMax: 30000,
    plantHeightCm: 160,
  },
  {
    ...baccatumDefaults,
    slug: "aji-amarillo",
    name: "Aji Amarillo",
    aliases: ["Keltainen aji"],
    summary:
      "Perulaisen keittiön kulmakivi. Pitkät, oranssinkeltaiset hedelmät tuovat kastikkeisiin syvän hedelmäisen aromin.",
    shuMin: 30000,
    shuMax: 50000,
    daysToHarvestMin: 105,
    daysToHarvestMax: 135,
    plantHeightCm: 150,
  },
  {
    ...baccatumDefaults,
    slug: "sugar-rush-stripey",
    name: "Sugar Rush Stripey",
    aliases: ["Sugar Rush, Stripey", "Sugar Rush Peach Striped", "Stripey"],
    summary:
      "Näyttävä persikankeltainen baccatum-chili, johon kehittyy kypsyessään kirkkaanpunaisia raitoja. Erittäin makea, rapsakka ja hedelmäinen; vaatii pitkän kypsymisajan.",
    shuMin: 25000,
    shuMax: 50000,
    daysToHarvestMin: 110,
    daysToHarvestMax: 145,
    plantHeightCm: 140,
  },
  {
    ...baccatumDefaults,
    slug: "tepin-x-lemon-drop-f7",
    name: "Tepin x Lemon Drop (F7)",
    aliases: ["Tepin x Lemon Drop", "Chiltepin x Lemon Drop"],
    scientificName: "Capsicum annuum × Capsicum baccatum",
    summary:
      "Villichili Chiltepinin ja Lemon Dropin risteytys (F7). Tuottaa runsaasti pieniä, sitruksisen aromaattisia ja napakan tulisia hedelmiä tuuheassa pensaassa.",
    shuMin: 30000,
    shuMax: 80000,
    daysToHarvestMin: 85,
    daysToHarvestMax: 115,
    plantHeightCm: 110,
  },

  // --- Chilit: Capsicum annuum ---
  {
    ...annuumDefaults,
    slug: "jalapeno",
    name: "Jalapeño",
    aliases: ["Jalapeno", "Early Jalapeno"],
    summary:
      "Mehevä ja monikäyttöinen klassikko. Usein käytetään vihreänä, mutta kypsyy kirkkaan punaiseksi ja makeammaksi.",
    shuMin: 2500,
    shuMax: 8000,
    plantHeightCm: 80,
    sourceUrl: "https://fi.wikipedia.org/wiki/Jalape%C3%B1o",
  },
  {
    ...annuumDefaults,
    slug: "cayenne",
    name: "Cayenne",
    aliases: ["Cayenne Long Slim"],
    summary:
      "Pitkät, ohuet punaiset palkot sopivat loistavasti kuivattamiseen ja jauheeksi. Helppo ja nopea kasvatettava.",
    shuMin: 30000,
    shuMax: 50000,
    plantHeightCm: 85,
    sourceUrl: "https://fi.wikipedia.org/wiki/Cayennepippuri",
  },
  {
    ...annuumDefaults,
    slug: "serrano",
    name: "Serrano",
    aliases: ["Serrano Tampiqueno"],
    summary:
      "Rapea ja raikas salsachili, hieman jalapeñoa tulisempi ja ohuempikuorinen.",
    shuMin: 10000,
    shuMax: 23000,
    plantHeightCm: 90,
    sourceUrl: "https://en.wikipedia.org/wiki/Serrano_pepper",
  },
  {
    ...annuumDefaults,
    slug: "padron",
    name: "Padrón",
    aliases: ["Pimientos de Padron", "Padron"],
    summary:
      "Espanjalainen tapas-chili, joka paistetaan vihreänä oliiviöljyssä merisuolan kanssa. Useimmat ovat mietoja, mutta osa yllättää tulisuudellaan.",
    shuMin: 500,
    shuMax: 2500,
    daysToHarvestMin: 60,
    daysToHarvestMax: 80,
    plantHeightCm: 85,
    sourceUrl: "https://en.wikipedia.org/wiki/Padr%C3%B3n_pepper",
  },
  {
    ...annuumDefaults,
    slug: "poblano",
    name: "Poblano",
    aliases: ["Ancho"],
    summary:
      "Suuri, tummanvihreä ja miedon täyteläinen chili, joka sopii täyttämiseen. Kuivattuna tunnetaan nimellä ancho.",
    shuMin: 1000,
    shuMax: 2000,
    plantHeightCm: 80,
    sourceUrl: "https://en.wikipedia.org/wiki/Poblano",
  },
  {
    ...annuumDefaults,
    slug: "thai-birds-eye",
    name: "Thai Bird's Eye",
    aliases: ["Thai chili", "Prik Kee Noo"],
    summary:
      "Pienet, pystyssä kasvavat erittäin aromaattiset ja kipakat chilit aasialaiseen ruoanlaittoon.",
    shuMin: 50000,
    shuMax: 100000,
    plantHeightCm: 75,
  },
  {
    ...annuumDefaults,
    slug: "hungarian-hot-wax",
    name: "Hungarian Hot Wax",
    aliases: ["Unkarilainen vahachili"],
    summary:
      "Aikainen ja kylmänkestävä chili, jonka hedelmät vaihtavat väriä keltaisesta oranssiin ja punaiseen.",
    shuMin: 5000,
    shuMax: 15000,
    daysToHarvestMin: 65,
    daysToHarvestMax: 85,
    plantHeightCm: 75,
  },
  {
    ...annuumDefaults,
    slug: "bolivian-rainbow",
    name: "Bolivian Rainbow",
    aliases: ["Sateenkaarichili"],
    summary:
      "Näyttävä koristechili, jossa hedelmät ovat samanaikaisesti liiloja, keltaisia, oransseja ja punaisia. Täysin syötävä ja napakan tulinen.",
    shuMin: 10000,
    shuMax: 30000,
    potSizeLiters: 5,
    plantHeightCm: 55,
  },
  {
    ...annuumDefaults,
    slug: "apache",
    name: "Apache",
    aliases: ["Apache F1"],
    summary:
      "Kompakti, ikkunalaudalle ja pieneen kasvatustelttaan sopiva runsassatoinen chili.",
    shuMin: 50000,
    shuMax: 80000,
    potSizeLiters: 4,
    plantHeightCm: 45,
  },
  {
    ...annuumDefaults,
    slug: "shishito",
    name: "Shishito",
    aliases: ["Japanilainen paistochili"],
    summary:
      "Japanilainen mieto ja ohutkuorinen herkku, joka sopii pannulla rakkuloille paistettavaksi.",
    shuMin: 50,
    shuMax: 200,
    daysToHarvestMin: 60,
    daysToHarvestMax: 75,
    plantHeightCm: 80,
  },

  // --- Chilit: Capsicum frutescens ---
  {
    ...frutescensDefaults,
    slug: "tabasco",
    name: "Tabasco",
    aliases: ["Tabasco chili"],
    summary:
      "Klassisen kastikkeen mehukas pikkuchili. Hedelmät irtoavat helposti kannasta täysin punaisina.",
    shuMin: 30000,
    shuMax: 50000,
    plantHeightCm: 100,
    sourceUrl: "https://en.wikipedia.org/wiki/Tabasco_pepper",
  },
  {
    ...frutescensDefaults,
    slug: "piri-piri",
    name: "Piri Piri",
    aliases: ["African Bird's Eye", "Peri Peri"],
    summary:
      "Pieni mutta pippurinen lajike, joka sopii loistavasti marinadiöljyihin ja kastikkeisiin.",
    shuMin: 50000,
    shuMax: 175000,
    plantHeightCm: 70,
    sourceUrl: "https://en.wikipedia.org/wiki/Piri_piri",
  },

  // --- Chilit: Capsicum chinense ---
  {
    ...chinenseDefaults,
    slug: "habanero-orange",
    name: "Habanero Orange",
    aliases: ["Habanero", "Oranssi habanero"],
    summary:
      "Trooppisen hedelmäinen ja aromaattinen klassikko. Vaatii lämpimän idätyksen ja pitkän kasvukauden.",
    shuMin: 150000,
    shuMax: 350000,
    plantHeightCm: 95,
    sourceUrl: "https://fi.wikipedia.org/wiki/Habanero",
  },
  {
    ...chinenseDefaults,
    slug: "habanero-chocolate",
    name: "Habanero Chocolate",
    aliases: ["Congo Black", "Suklaahabanero"],
    summary:
      "Tummanruskea, syvän savuinen ja perushabaneroa tulisempi chinense-lajike.",
    shuMin: 300000,
    shuMax: 575000,
    plantHeightCm: 100,
  },
  {
    ...chinenseDefaults,
    slug: "fatalii",
    name: "Fatalii",
    aliases: ["Fatalii Yellow"],
    summary:
      "Afrikkalaisperäinen kirkkaankeltainen chili, jolla on poikkeuksellisen raikas sitruksinen aromi ja nopeasti iskevä tulisuus.",
    shuMin: 125000,
    shuMax: 400000,
    plantHeightCm: 95,
    sourceUrl: "https://en.wikipedia.org/wiki/Fatalii",
  },
  {
    ...chinenseDefaults,
    slug: "scotch-bonnet",
    name: "Scotch Bonnet",
    aliases: ["Jamaican Scotch Bonnet"],
    summary:
      "Karibialaisen keittiön tähti — makea, hedelmäinen ja aromaattinen hattu- tai lyhtymäinen chili.",
    shuMin: 100000,
    shuMax: 350000,
    plantHeightCm: 95,
    sourceUrl: "https://en.wikipedia.org/wiki/Scotch_bonnet",
  },
  {
    ...chinenseDefaults,
    slug: "biquinho",
    name: "Biquinho",
    aliases: ["Chupetinho", "Pisaraohchili"],
    summary:
      "Brasilialainen pisaranmuotoinen chili, jossa on chinense-lajien hedelmäinen tuoksu lähes ilman tulisuutta.",
    shuMin: 500,
    shuMax: 1500,
    plantHeightCm: 70,
  },
  {
    ...chinenseDefaults,
    slug: "naga-morich",
    name: "Naga Morich",
    aliases: ["Dorset Naga"],
    summary:
      "Suomalaisharrastajien suosima superchili. Poikkeuksellisen aromikas ja erittäin tulinen.",
    shuMin: 800000,
    shuMax: 1500000,
    daysToHarvestMin: 120,
    daysToHarvestMax: 155,
    plantHeightCm: 110,
    sourceUrl: "https://fi.wikipedia.org/wiki/Naga_morich",
  },
  {
    ...chinenseDefaults,
    slug: "bhut-jolokia",
    name: "Bhut Jolokia",
    aliases: ["Ghost Pepper", "Haamuchili"],
    summary:
      "Intialainen legendaarinen superchili, jossa hedelmäinen alkuvaihe vaihtuu viiveellä voimakkaaseen poltteeseen.",
    shuMin: 850000,
    shuMax: 1041427,
    daysToHarvestMin: 120,
    daysToHarvestMax: 160,
    plantHeightCm: 115,
    sourceUrl: "https://fi.wikipedia.org/wiki/Bhut_jolokia",
  },
  {
    ...chinenseDefaults,
    slug: "carolina-reaper",
    name: "Carolina Reaper",
    aliases: ["Reaper", "HP22B"],
    summary:
      "Äärimmäisen tulinen superchili. Vaatii lämpimän kasvatusteltan, tarkan lannoituksen ja aikaisen kylvön talvella.",
    shuMin: 1400000,
    shuMax: 2200000,
    daysToHarvestMin: 120,
    daysToHarvestMax: 160,
    potSizeLiters: 15,
    plantHeightCm: 120,
    sourceUrl: "https://fi.wikipedia.org/wiki/Carolina_Reaper",
  },
  {
    ...chinenseDefaults,
    slug: "trinidad-moruga-scorpion",
    name: "Trinidad Moruga Scorpion",
    aliases: ["Moruga Scorpion"],
    summary:
      "Hedelmiä runsaasti tuottava superchili, jonka hedelmät muistuttavat ryppyistä lyhtyä.",
    shuMin: 1200000,
    shuMax: 2000000,
    daysToHarvestMin: 120,
    daysToHarvestMax: 160,
    potSizeLiters: 15,
    plantHeightCm: 120,
  },
  {
    ...chinenseDefaults,
    slug: "carolina-reaper-white",
    name: "Carolina Reaper White",
    aliases: ["Carolina Reaper, White", "White Carolina Reaper"],
    summary:
      "Harvinainen kermanvalkoinen värimuunnos Carolina Reaperista. Erittäin tulinen superchili, jossa on hieman raikkaampi ja hedelmäisempi aromi kuin punaisessa versiossa.",
    shuMin: 1200000,
    shuMax: 2000000,
    daysToHarvestMin: 120,
    daysToHarvestMax: 160,
    potSizeLiters: 15,
    plantHeightCm: 115,
  },
  {
    ...chinenseDefaults,
    slug: "reaper-pink-peach",
    name: "Reaper Pink Peach",
    aliases: ["Carolina Reaper Pink Peach", "Pink Peach Reaper"],
    summary:
      "Vaaleanpunaisen ja persikan sävyihin kypsyvä Carolina Reaper -linjan superchili. Ryppyinen kuori, trooppisen hedelmäinen tuoksu ja erittäin voimakas polte.",
    shuMin: 1200000,
    shuMax: 2000000,
    daysToHarvestMin: 120,
    daysToHarvestMax: 160,
    potSizeLiters: 15,
    plantHeightCm: 115,
  },
  {
    ...chinenseDefaults,
    slug: "charapita",
    name: "Charapita",
    aliases: ["Aji Charapita", "Ají Charapita"],
    summary:
      "Perulainen villiherkku ja yksi maailman arvostetuimmista chileistä. Satoja herneenkokoisia, kirkkaankeltaisia ja poikkeuksellisen aromaattisia hedelmiä tuuheassa pensaassa.",
    shuMin: 30000,
    shuMax: 100000,
    daysToHarvestMin: 95,
    daysToHarvestMax: 130,
    potSizeLiters: 10,
    plantHeightCm: 80,
    sourceUrl: "https://en.wikipedia.org/wiki/Aj%C3%AD_charapita",
  },
  {
    ...chinenseDefaults,
    slug: "chupetinho-white",
    name: "Chupetinho White",
    aliases: ["Chupetinho, White", "Biquinho White", "Valkoinen Biquinho"],
    summary:
      "Valkoinen muunnos brasilialaisesta pisarachilistä. Erittäin satoisa, rapea ja hedelmäisen aromaattinen naposteluchili, jossa on hyvin mieto tulisuus.",
    shuMin: 500,
    shuMax: 2000,
    daysToHarvestMin: 90,
    daysToHarvestMax: 120,
    potSizeLiters: 10,
    plantHeightCm: 75,
  },
  {
    ...chinenseDefaults,
    slug: "fried-chicken",
    name: "Fried Chicken",
    aliases: ["Fried Chicken Pepper"],
    summary:
      "Rapeapintainen, oranssinpersikkainen ja nimensä mukaisesti friteerattua kanaa muistuttava superchili. Voimakas, kukkaisen hedelmäinen chinense-aromi ja kova tulisuus.",
    shuMin: 800000,
    shuMax: 1300000,
    daysToHarvestMin: 115,
    daysToHarvestMax: 150,
    potSizeLiters: 12,
    plantHeightCm: 105,
  },
  {
    ...chinenseDefaults,
    slug: "madame-jeanette",
    name: "Madame Jeanette",
    aliases: ["Suriname Yellow", "Madame Jeanet"],
    summary:
      "Surinamelainen klassikko — kirkkaankeltainen, mangon ja ananaksen sävyinen erittäin aromaattinen chili. Loistava kastikkeisiin ja marinadeihin.",
    shuMin: 125000,
    shuMax: 325000,
    daysToHarvestMin: 95,
    daysToHarvestMax: 130,
    potSizeLiters: 12,
    plantHeightCm: 100,
    sourceUrl: "https://en.wikipedia.org/wiki/Madame_Jeanette",
  },

  // --- Chilit: Capsicum pubescens ---
  {
    ...pubescensDefaults,
    slug: "rocoto-manzano",
    name: "Rocoto Manzano",
    aliases: ["Rocoto", "Omenachili", "Puuchili"],
    summary:
      "Karvalehtinen, violettikukkainen Andien chili mustilla siemenillä. Mehukkaat, omenamaisen paksut hedelmät ja hyvä viileänsieto.",
    shuMin: 30000,
    shuMax: 100000,
    plantHeightCm: 150,
    sourceUrl: "https://en.wikipedia.org/wiki/Capsicum_pubescens",
  },

  // --- Kurkut ---
  {
    ...cucumberDefaults,
    slug: "kurkku-profi",
    name: "Profi (avomaankurkku)",
    aliases: ["Profi F1"],
    summary:
      "Satoisa ja kestävä partenokarppinen (itsepölytteinen) avomaankurkku, joka ei karvaannu helposti.",
    plantHeightCm: 180,
  },
  {
    ...cucumberDefaults,
    slug: "kurkku-passandra",
    name: "Passandra (kasvihuonekurkku)",
    aliases: ["Passandra F1"],
    summary:
      "Itsepölytteinen kasvihuone- ja ruukkukurkku. Tuottaa ohuen kuoren, rapean maun ja noin 15 cm pitkiä hedelmiä.",
    plantHeightCm: 200,
  },
  {
    ...cucumberDefaults,
    slug: "kurkku-beth-alpha",
    name: "Beth Alpha",
    aliases: ["Beit Alpha"],
    summary:
      "Perinteinen, makea ja ohutkuorinen pikkukurkku, joka menestyy myös suuressa ruukussa parvekkeella.",
    plantHeightCm: 160,
  },
  {
    ...cucumberDefaults,
    slug: "kurkku-hopeline",
    name: "Hopeline (amppelikurkku)",
    aliases: ["Hopeline F1"],
    summary:
      "Kompakti, alaspäin kasvava ruukku- ja amppelikurkku. Erinomainen pieneen tilaan tai sisäkasvatukseen.",
    potSizeLiters: 8,
    plantHeightCm: 90,
  },
  {
    ...cucumberDefaults,
    slug: "sitruunakurkku",
    name: "Sitruunakurkku",
    aliases: ["Lemon Cucumber", "Crystal Apple"],
    summary:
      "Hauska, pyöreä ja keltainen vanha perinnelajike. Mieto, makea ja ei kitkeröidy helposti.",
    plantHeightCm: 160,
  },
  {
    ...cucumberDefaults,
    slug: "kurkku-marketmore",
    name: "Marketmore 76",
    aliases: ["Marketmore"],
    summary:
      "Tummanvihreä ja taudinkestävä avomaankurkku. Vaatii pölytyksen (ulkokasvatus tai sivellin sisällä).",
    plantHeightCm: 180,
  },

  // --- Tomaatit ---
  {
    ...tomatoDefaults,
    slug: "tomaatti-sungold",
    name: "Sungold",
    aliases: ["Sungold F1"],
    summary:
      "Maailmankuulu oranssi kirsikkatomaatti, jossa on poikkeuksellisen makea ja hedelmäinen maku. Runkotomaatti, tarvitsee varkaudenpoiston.",
    daysToHarvestMin: 55,
    daysToHarvestMax: 65,
    plantHeightCm: 200,
  },
  {
    ...tomatoDefaults,
    slug: "tomaatti-tumbling-tom",
    name: "Tumbling Tom",
    aliases: ["Tumbling Tom Red", "Tumbling Tom Yellow"],
    summary:
      "Matala amppeli- ja ruukkutomaatti, josta ei tarvitse poistaa varkaita. Helppo sisällä, parvekkeella ja terassilla.",
    potSizeLiters: 6,
    plantHeightCm: 45,
  },
  {
    ...tomatoDefaults,
    slug: "tomaatti-moneymaker",
    name: "Moneymaker",
    aliases: ["Moneymaker runkotomaatti"],
    summary:
      "Luotettava englantilainen peruslajike tasakokoisilla punaisilla hedelmillä.",
    plantHeightCm: 180,
  },
  {
    ...tomatoDefaults,
    slug: "tomaatti-brandywine",
    name: "Brandywine",
    aliases: ["Pink Brandywine"],
    summary:
      "Legendaarinen suuri perinnepihvitomaatti runsaalla aromilla.",
    daysToHarvestMin: 80,
    daysToHarvestMax: 100,
    potSizeLiters: 20,
    plantHeightCm: 190,
  },
  {
    ...tomatoDefaults,
    slug: "tomaatti-san-marzano",
    name: "San Marzano",
    aliases: ["Luumutomaatti San Marzano"],
    summary:
      "Italialainen kastike- ja säilöntätomaatti, jossa on vähän siemeniä ja kiinteä malto.",
    daysToHarvestMin: 75,
    daysToHarvestMax: 90,
    plantHeightCm: 180,
  },
  {
    ...tomatoDefaults,
    slug: "tomaatti-tanskan-vienti",
    name: "Tanskan Vienti",
    aliases: ["Dansk Export"],
    summary:
      "Suomessa hyvin viihtyvä perinteinen, aikainen ja aromikas pensas-/runkotomaatti.",
    daysToHarvestMin: 60,
    daysToHarvestMax: 75,
    plantHeightCm: 120,
  },
  {
    ...tomatoDefaults,
    slug: "tomaatti-black-cherry",
    name: "Black Cherry",
    aliases: ["Musta kirsikkatomaatti"],
    summary:
      "Tumman mahonginpunainen, erittäin täyteläinen kirsikkatomaatti.",
    daysToHarvestMin: 65,
    daysToHarvestMax: 75,
    plantHeightCm: 200,
  },

  // --- Paprikat ---
  {
    ...sweetPepperDefaults,
    slug: "paprika-california-wonder",
    name: "California Wonder",
    aliases: ["Makea paprika"],
    summary:
      "Klassinen iso, paksuseinäinen ja makea vihannespaprika.",
    shuMin: 0,
    shuMax: 0,
    plantHeightCm: 75,
  },
  {
    ...sweetPepperDefaults,
    slug: "paprika-ramiro",
    name: "Ramiro",
    aliases: ["Suippopaprika Ramiro"],
    summary:
      "Pitkä, ohutkuorinen ja poikkeuksellisen makea punainen suippopaprika.",
    shuMin: 0,
    shuMax: 0,
    plantHeightCm: 90,
  },
  {
    ...sweetPepperDefaults,
    slug: "paprika-snack",
    name: "Snack-paprika",
    aliases: ["Mini paprika", "Baby Bell"],
    summary:
      "Runsassatoinen minipaprika, jonka pienet hedelmät kypsyvät nopeasti myös ruukussa.",
    shuMin: 0,
    shuMax: 0,
    potSizeLiters: 7,
    plantHeightCm: 65,
  },

  // --- Yrtit & muut ---
  {
    ...herbDefaults,
    slug: "basilika-genovese",
    name: "Basilika 'Genovese'",
    aliases: ["Makea basilika", "Pesto-basilika"],
    scientificName: "Ocimum basilicum",
    summary:
      "Lämpöä ja valoa rakastava klassinen pestobasilika. Latvo säännöllisesti tuuhean kasvun takaamiseksi.",
    tempDayMinC: 20,
    tempDayMaxC: 26,
    tempNightMinC: 15,
    plantHeightCm: 45,
  },
  {
    ...herbDefaults,
    slug: "korianteri",
    name: "Korianteri",
    aliases: ["Cilantro"],
    scientificName: "Coriandrum sativum",
    summary:
      "Kylmemmästä pitävä aromiyrtti salsaan ja aasialaisiin ruokiin. Kukkii herkästi kuumuudessa.",
    tempDayMinC: 15,
    tempDayMaxC: 22,
    plantHeightCm: 40,
  },
  {
    ...herbDefaults,
    slug: "rosmariini",
    name: "Rosmariini",
    scientificName: "Salvia rosmarinus",
    summary:
      "Monivuotinen välimerenyrtti, joka pitää runsaasta valosta ja niukasta kastelusta.",
    wateringNotes: "Anna mullan kuivua selvästi kastelujen välillä.",
    plantHeightCm: 60,
  },
  {
    ...herbDefaults,
    slug: "timjami",
    name: "Timjami",
    scientificName: "Thymus vulgaris",
    summary:
      "Kestävä ja voimakasarominen mausteyrtti valoisaan paikkaan.",
    plantHeightCm: 30,
  },
  {
    ...herbDefaults,
    slug: "piparminttu",
    name: "Piparminttu",
    scientificName: "Mentha × piperita",
    summary:
      "Nopeakasvuinen ja leviävä yrtti — kasvata aina omassa ruukussaan.",
    potSizeLiters: 5,
    plantHeightCm: 55,
  },
  {
    ...herbDefaults,
    slug: "ruohosipuli",
    name: "Ruohosipuli",
    scientificName: "Allium schoenoprasum",
    summary:
      "Monivuotinen ja kestävä perusyrtti, jota voi leikata pitkin kautta.",
    plantHeightCm: 35,
  },
  {
    ...herbDefaults,
    slug: "persilja",
    name: "Sileälehtinen persilja",
    aliases: ["Persilja"],
    scientificName: "Petroselinum crispum",
    summary:
      "Aromikas persilja; itää hitaasti (2–3 viikkoa), siementen liotus nopeuttaa.",
    germinationDaysMin: 14,
    germinationDaysMax: 28,
    plantHeightCm: 40,
  },
  {
    category: "vihannes",
    speciesGroup: "vegetable",
    slug: "kesakurpitsa-black-beauty",
    name: "Kesäkurpitsa 'Black Beauty'",
    aliases: ["Black Beauty", "Zucchini"],
    scientificName: "Cucurbita pepo",
    summary:
      "Tuottoisa, tummanvihreä pensaskesäkurpitsa, joka palkitsee säännöllisen sadonkorjuun.",
    germinationDaysMin: 5,
    germinationDaysMax: 10,
    germinationTempMinC: 20,
    germinationTempMaxC: 26,
    daysToHarvestMin: 50,
    daysToHarvestMax: 65,
    tempDayMinC: 18,
    tempDayMaxC: 26,
    tempNightMinC: 12,
    humidityMinPct: 50,
    humidityMaxPct: 75,
    lightHoursMin: 12,
    lightHoursMax: 16,
    potSizeLiters: 30,
    plantHeightCm: 70,
    wateringNotes: "Runsas kastelu juurelle hellepäivinä.",
    fertilizingNotes: "Ravinneahne — kompostia ja säännöllistä luonnonlannoitetta.",
    soilNotes: "Syvä, runsasravinteinen puutarhamulta.",
  },
];
