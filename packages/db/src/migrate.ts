import { realpathSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Pool } from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, "..", "drizzle", "migrations");

export async function runMigrations(migratorUrl: string): Promise<string[]> {
  const pool = new Pool({ connectionString: migratorUrl, max: 1 });
  const applied: string[] = [];
  try {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version TEXT PRIMARY KEY,
          applied_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      const files = (await readdir(MIGRATIONS_DIR))
        .filter((f) => f.endsWith(".sql"))
        .sort();

      for (const file of files) {
        const check = await client.query("SELECT 1 FROM schema_migrations WHERE version = $1", [
          file
        ]);
        if ((check.rowCount ?? 0) > 0) continue;

        const sqlText = await readFile(join(MIGRATIONS_DIR, file), "utf8");
        await client.query("BEGIN");
        try {
          await client.query(sqlText);
          await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [file]);
          await client.query("COMMIT");
          applied.push(file);
        } catch (err) {
          await client.query("ROLLBACK");
          throw err;
        }
      }
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
  return applied;
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  const url = process.env.DATABASE_MIGRATOR_URL;
  if (!url) {
    console.error("ERROR: DATABASE_MIGRATOR_URL is required to run migrations.");
    process.exit(1);
  }
  runMigrations(url)
    .then((list) => {
      if (list.length === 0) {
        console.log("Database migrations up to date (0 new migrations applied).");
      } else {
        console.log(`Applied ${list.length} migration(s): ${list.join(", ")}`);
      }
    })
    .catch((err: unknown) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
