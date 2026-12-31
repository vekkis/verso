import { and, eq, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const RESERVED_USERNAMES = new Set([
  "alueet",
  "api",
  "asennus",
  "asetukset",
  "kasvit",
  "kirjaudu",
  "kutsu",
  "lajikkeet",
  "admin",
  "login",
  "logout",
  "setup",
  "settings",
  "plants",
  "zones",
  "varieties",
  "public",
  "static",
  "icons",
  "favicon.ico",
  "manifest.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "health",
  "u",
  "user",
  "users",
]);

export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/å/g, "a")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function validateUsername(username: string): string | null {
  if (username.length < 2) {
    return "Käyttäjänimen on oltava vähintään 2 merkkiä pitkä.";
  }
  if (username.length > 32) {
    return "Käyttäjänimi voi olla enintään 32 merkkiä pitkä.";
  }
  if (!/^[a-z0-9][a-z0-9_-]*[a-z0-9]$/.test(username) && !/^[a-z0-9]{2}$/.test(username)) {
    return "Käyttäjänimi saa sisältää vain pieniä kirjaimia (a–z), numeroita, viivaa (-) ja alaviivaa (_).";
  }
  if (RESERVED_USERNAMES.has(username)) {
    return "Tämä käyttäjänimi on varattu järjestelmän käyttöön.";
  }
  return null;
}

export async function isUsernameTaken(
  username: string,
  excludeUserId?: string
): Promise<boolean> {
  const db = getDb();
  const normalized = username.toLowerCase();
  const whereClause = excludeUserId
    ? and(
        sql`lower(${schema.users.username}) = ${normalized}`,
        ne(schema.users.id, excludeUserId)
      )
    : sql`lower(${schema.users.username}) = ${normalized}`;

  const [existing] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(whereClause)
    .limit(1);

  return Boolean(existing);
}

export async function generateUniqueUsername(seedText: string): Promise<string> {
  let base = normalizeUsername(seedText);
  if (base.length < 2 || RESERVED_USERNAMES.has(base)) {
    base = "puutarhuri";
  }
  if (!(await isUsernameTaken(base))) {
    return base;
  }
  for (let i = 2; i < 100; i += 1) {
    const candidate = `${base.slice(0, 28)}-${i}`;
    if (!(await isUsernameTaken(candidate))) {
      return candidate;
    }
  }
  return `${base.slice(0, 24)}-${Date.now().toString(36).slice(-4)}`;
}

export async function createStarterZonesForUser(
  userId: string,
  username: string
): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: schema.zones.id })
    .from(schema.zones)
    .where(eq(schema.zones.ownerId, userId))
    .limit(1);

  if (existing.length > 0) return;

  const suffix = username.slice(0, 24);
  const starterZones = [
    {
      ownerId: userId,
      slug: `kasvatusteltta-${suffix}`,
      name: "Kasvatusteltta",
      zoneType: "grow_tent" as const,
      description: "Sisäkasvatusteltta esikasvatukseen ja anturiseurantaan.",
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
      ownerId: userId,
      slug: `ikkunalauta-${suffix}`,
      name: "Ikkunalauta / ulkokasvatus",
      zoneType: "indoor" as const,
      description: "Valoisa ikkuna, parveke tai kasvihuone kesäkaudelle.",
      targetTempMinC: 18,
      targetTempMaxC: 26,
      isPublic: true,
      isPublicTelemetry: false,
      sortOrder: 2,
    },
  ];

  await db
    .insert(schema.zones)
    .values(starterZones)
    .onConflictDoNothing({ target: schema.zones.slug });
}
