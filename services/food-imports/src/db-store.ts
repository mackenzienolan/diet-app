import { and, eq, isNull } from "drizzle-orm";
import {
  createDb,
  foodImportBatches,
  foodItems,
  foodServingUnits,
  type NutritionSnapshotJson,
} from "@diet-app/db";
import { normalizeSearchName } from "@diet-app/domain";
import type { FoodUpsertStore, ImportBatchWriter, ImportableFoodRecord } from "./types";

export type Db = ReturnType<typeof createDb>;

function toNutritionSnapshotJson(record: ImportableFoodRecord): NutritionSnapshotJson {
  return {
    servingQuantity: record.defaultNutrition.servingQuantity,
    servingUnit: record.defaultNutrition.servingUnit,
    macros: record.defaultNutrition.macros,
    micros: record.defaultNutrition.micros,
    capturedAt: new Date().toISOString(),
    foodName: record.name,
    brand: record.brand,
  };
}

export function createDrizzleFoodUpsertStore(db: Db): FoodUpsertStore {
  return {
    async findBySourceExternalId(sourceType, sourceExternalId) {
      const row = await db.query.foodItems.findFirst({
        where: and(
          eq(foodItems.sourceType, sourceType),
          eq(foodItems.sourceExternalId, sourceExternalId),
          isNull(foodItems.userId),
        ),
      });
      return row ? { id: row.id } : null;
    },

    async upsertPublicFood(record) {
      const existing = await this.findBySourceExternalId(record.sourceType, record.sourceExternalId);
      const now = new Date();
      const trustMetadata = {
        sourceType: record.sourceType,
        sourceExternalId: record.sourceExternalId,
        sourceUrl: record.sourceUrl,
        importedAt: now.toISOString(),
        confidence: record.confidence,
        verificationLevel: record.verificationLevel,
      };

      const values = {
        userId: null,
        name: record.name,
        brand: record.brand ?? null,
        barcode: record.barcode ?? null,
        sourceType: record.sourceType,
        sourceExternalId: record.sourceExternalId,
        searchNameNormalized: normalizeSearchName(record.name, record.brand),
        defaultNutrition: toNutritionSnapshotJson(record),
        trustMetadata,
        searchable: record.searchable,
        updatedAt: now,
      };

      if (existing) {
        await db.update(foodItems).set(values).where(eq(foodItems.id, existing.id));
        await db
          .delete(foodServingUnits)
          .where(eq(foodServingUnits.foodItemId, existing.id));
        await db.insert(foodServingUnits).values({
          foodItemId: existing.id,
          name: record.defaultNutrition.servingUnit.name,
          gramsMultiplier: record.defaultNutrition.servingUnit.gramsMultiplier?.toString(),
          householdMeasure: record.defaultNutrition.servingUnit.householdMeasure ?? null,
        });
        return "updated";
      }

      const [created] = await db.insert(foodItems).values(values).returning({ id: foodItems.id });
      await db.insert(foodServingUnits).values({
        foodItemId: created!.id,
        name: record.defaultNutrition.servingUnit.name,
        gramsMultiplier: record.defaultNutrition.servingUnit.gramsMultiplier?.toString(),
        householdMeasure: record.defaultNutrition.servingUnit.householdMeasure ?? null,
      });
      return "inserted";
    },
  };
}

export function createDrizzleImportBatchWriter(db: Db): ImportBatchWriter {
  return {
    async startBatch(sourceType) {
      const [batch] = await db
        .insert(foodImportBatches)
        .values({ sourceType, status: "running" })
        .returning({ id: foodImportBatches.id });
      return batch!.id;
    },

    async completeBatch(batchId, result) {
      await db
        .update(foodImportBatches)
        .set({
          status: result.errorMessage ? "failed" : "completed",
          insertedCount: result.inserted,
          updatedCount: result.updated,
          skippedCount: result.skipped,
          errorMessage: result.errorMessage ?? null,
          completedAt: new Date(),
        })
        .where(eq(foodImportBatches.id, batchId));
    },
  };
}

export function createImportServices(connectionString: string) {
  const db = createDb(connectionString);
  return {
    db,
    store: createDrizzleFoodUpsertStore(db),
    batchWriter: createDrizzleImportBatchWriter(db),
  };
}
