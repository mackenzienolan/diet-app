import type { FoodSourceType } from "@diet-app/domain";
import type { FoodUpsertStore, ImportBatchResult, ImportBatchWriter, ImportableFoodRecord } from "./types";
import { validateImportableFood } from "./usda/mapper";

export async function runImportBatch(
  records: ImportableFoodRecord[],
  store: FoodUpsertStore,
  batchWriter: ImportBatchWriter,
  sourceType: FoodSourceType,
): Promise<ImportBatchResult> {
  const batchId = await batchWriter.startBatch(sourceType);
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  try {
    for (const record of records) {
      if (!validateImportableFood(record)) {
        skipped += 1;
        continue;
      }

      const outcome = await store.upsertPublicFood(record);
      if (outcome === "inserted") inserted += 1;
      else if (outcome === "updated") updated += 1;
      else skipped += 1;
    }

    await batchWriter.completeBatch(batchId, { inserted, updated, skipped });
    return { batchId, inserted, updated, skipped };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import failed";
    await batchWriter.completeBatch(batchId, { inserted, updated, skipped, errorMessage: message });
    throw error;
  }
}

export async function importUsdaFixture(
  fixturePath: string,
  store: FoodUpsertStore,
  batchWriter: ImportBatchWriter,
  mapRecord: (raw: unknown) => ImportableFoodRecord,
): Promise<ImportBatchResult> {
  const file = Bun.file(fixturePath);
  const records = (await file.json()) as unknown[];
  const mapped = records.map(mapRecord);
  return runImportBatch(mapped, store, batchWriter, "usda");
}
