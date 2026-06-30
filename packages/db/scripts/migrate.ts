import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { MIGRATION_ADVISORY_LOCK_ID } from "../src/migration-lock";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://dietapp:dietapp@localhost:5434/dietapp";

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), "../drizzle");

async function runMigrations() {
  const pool = new pg.Pool({ connectionString });
  const client = await pool.connect();

  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_ADVISORY_LOCK_ID]);
    const db = drizzle(client);
    await migrate(db, { migrationsFolder });
    console.log("Migrations applied successfully.");
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_ADVISORY_LOCK_ID]);
    } catch {
      // best-effort unlock
    }
    client.release();
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
