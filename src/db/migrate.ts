import fs from "fs/promises";
import path from "path";
import { getPool, closeDb } from "./index";

async function main() {
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  console.log(`[verso:migrate] Käytetään kansiota ${migrationsFolder}`);

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _verso_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const entries = await fs.readdir(migrationsFolder);
    const sqlFiles = entries
      .filter((name) => name.endsWith(".sql"))
      .sort((a, b) => a.localeCompare(b));

    const appliedRes = await client.query<{ filename: string }>(
      "SELECT filename FROM _verso_migrations"
    );
    const applied = new Set(appliedRes.rows.map((r) => r.filename));

    let count = 0;
    for (const filename of sqlFiles) {
      if (applied.has(filename)) continue;

      const sqlPath = path.join(migrationsFolder, filename);
      const sqlContent = await fs.readFile(sqlPath, "utf8");
      console.log(`[verso:migrate] Ajetaan ${filename}...`);

      await client.query("BEGIN");
      try {
        await client.query(sqlContent);
        await client.query(
          "INSERT INTO _verso_migrations (filename) VALUES ($1)",
          [filename]
        );
        await client.query("COMMIT");
        count += 1;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    console.log(
      `[verso:migrate] Valmis. Uusia migraatioita ajettu: ${count} / ${sqlFiles.length}.`
    );
  } finally {
    client.release();
  }
}

main()
  .catch((err) => {
    console.error("[verso:migrate] Virhe migraatiossa:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
