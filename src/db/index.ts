import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type VersoDb = NodePgDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __versoPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __versoDb: VersoDb | undefined;
}

export function getPool(): Pool {
  if (!global.__versoPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL puuttuu ympäristömuuttujista. Tarkista .env-tiedosto."
      );
    }
    global.__versoPool = new Pool({
      connectionString,
      max: 12,
      idleTimeoutMillis: 30_000,
    });
  }
  return global.__versoPool;
}

export function getDb(): VersoDb {
  if (!global.__versoDb) {
    global.__versoDb = drizzle(getPool(), { schema });
  }
  return global.__versoDb;
}

export async function closeDb(): Promise<void> {
  if (global.__versoPool) {
    await global.__versoPool.end();
    global.__versoPool = undefined;
    global.__versoDb = undefined;
  }
}

export { schema };
