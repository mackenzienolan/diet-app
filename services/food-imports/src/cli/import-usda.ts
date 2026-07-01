import path from "node:path";
import { fileURLToPath } from "node:url";
import { createImportServices } from "../db-store";
import { importUsdaFixture } from "../importer";
import { mapUsdaRecord, type UsdaFixtureRecord } from "../usda/mapper";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultFixture = path.resolve(__dirname, "../../fixtures/usda-sample.json");

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is required for import");
    process.exit(1);
  }

  const fixturePath = process.argv[2] ?? defaultFixture;
  const { store, batchWriter } = createImportServices(connectionString);
  const result = await importUsdaFixture(fixturePath, store, batchWriter, (raw) =>
    mapUsdaRecord(raw as UsdaFixtureRecord),
  );

  console.log(
    JSON.stringify({
      ok: true,
      fixturePath,
      inserted: result.inserted,
      updated: result.updated,
      skipped: result.skipped,
      batchId: result.batchId,
    }),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
