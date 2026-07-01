import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { describe, expect, test } from "bun:test";
import { foodServingUnitId } from "@diet-app/domain";
import { createDiaryRepository } from "@diet-app/sync";
import { createLocalStore, type LocalSchema } from "@diet-app/sync/local";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const DEVICE_ID = "22222222-2222-4222-8222-222222222222";
const SERVING_UNIT_ID = foodServingUnitId("33333333-3333-4333-8333-333333333333");
const NOW = "2026-06-30T12:00:00.000Z";

describe("offline diary logging", () => {
  test("saves entry locally without network after food selection", async () => {
    const sqlite = new Database(":memory:");
    const db = drizzle(sqlite) as BunSQLiteDatabase<LocalSchema>;
    const store = createLocalStore(db);
    const repo = createDiaryRepository(store);
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    await repo.createFoodLogEntry({
      userId: USER_ID,
      localDate: "2026-06-30",
      mealGroup: "lunch",
      source: "usda",
      foodItemId: "550e8400-e29b-41d4-a716-446655440030",
      quantity: 1,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot: {
        servingQuantity: 1,
        servingUnit: { id: SERVING_UNIT_ID, name: "serving" },
        macros: {
          calories: 120,
          proteinGrams: 4,
          carbohydrateGrams: 20,
          fatGrams: 2,
        },
        capturedAt: NOW,
        foodName: "Banana",
      },
      trustMetadata: {
        sourceType: "usda",
        sourceExternalId: "173944",
        importedAt: NOW,
        confidence: "high",
        verificationLevel: "public_database",
      },
    });

    const pending = await store.listPendingMutations();
    expect(pending).toHaveLength(1);

    const day = await repo.listDiaryDay("2026-06-30");
    expect(day.entries).toHaveLength(1);
    expect(day.entries[0]?.nutritionSnapshot).toMatchObject({ foodName: "Banana" });
  });
});
