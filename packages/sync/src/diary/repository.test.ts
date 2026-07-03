import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { describe, expect, test } from "bun:test";
import { foodServingUnitId } from "@diet-app/domain";
import { createDiaryRepository } from "./repository";
import { createLocalStore, type LocalSchema } from "../local/store";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const DEVICE_ID = "22222222-2222-4222-8222-222222222222";
const SERVING_UNIT_ID = foodServingUnitId("33333333-3333-4333-8333-333333333333");
const NOW = "2026-06-30T12:00:00.000Z";

const nutritionSnapshot = {
  servingQuantity: 1,
  servingUnit: { id: SERVING_UNIT_ID, name: "cup" },
  macros: {
    calories: 200,
    proteinGrams: 10,
    carbohydrateGrams: 25,
    fatGrams: 6,
  },
  capturedAt: NOW,
  foodName: "Oatmeal",
};

const trustMetadata = {
  sourceType: "usda" as const,
  sourceExternalId: "171688",
  importedAt: NOW,
  confidence: "high" as const,
  verificationLevel: "public_database" as const,
};

function createTestRepo() {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite) as BunSQLiteDatabase<LocalSchema>;
  const store = createLocalStore(db);
  const repo = createDiaryRepository(store);
  return { store, repo };
}

describe("diary repository", () => {
  test("create, list by day, and calculate totals", async () => {
    const { store, repo } = createTestRepo();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    await repo.createFoodLogEntry({
      userId: USER_ID,
      localDate: "2026-06-30",
      mealGroup: "breakfast",
      source: "usda",
      quantity: 2,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot,
      trustMetadata,
    });

    const day = await repo.listDiaryDay("2026-06-30");
    expect(day.entries).toHaveLength(1);
    expect(day.byMeal.breakfast).toHaveLength(1);

    const totals = repo.calculateDiaryTotals(day.entries);
    expect(totals.calories).toBe(400);
    expect(totals.proteinGrams).toBe(20);
  });

  test("update preserves source metadata", async () => {
    const { store, repo } = createTestRepo();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    const created = await repo.createFoodLogEntry({
      userId: USER_ID,
      localDate: "2026-06-30",
      mealGroup: "lunch",
      source: "usda",
      quantity: 1,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot,
      trustMetadata,
    });

    const updated = await repo.updateFoodLogEntry(created.id, {
      quantity: 2,
      mealGroup: "dinner",
    });

    expect(updated.source).toBe("usda");
    expect(updated.trustMetadata).toEqual(trustMetadata);
    expect(updated.mealGroup).toBe("dinner");
    expect(updated.quantity).toBe(2);
  });

  test("delete uses tombstone semantics", async () => {
    const { store, repo } = createTestRepo();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    const created = await repo.createFoodLogEntry({
      userId: USER_ID,
      localDate: "2026-06-30",
      mealGroup: "snack",
      source: "usda",
      quantity: 1,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot,
      trustMetadata,
    });

    await repo.deleteFoodLogEntry(created.id);
    const day = await repo.listDiaryDay("2026-06-30");
    expect(day.entries).toHaveLength(0);

    const tombstone = await store.getFoodLogEntry(created.id);
    expect(tombstone?.deletedAt).toBeTruthy();
  });

  test("listRecentFoods deduplicates by food name", async () => {
    const { store, repo } = createTestRepo();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    for (const meal of ["breakfast", "lunch"] as const) {
      await repo.createFoodLogEntry({
        userId: USER_ID,
        localDate: "2026-06-30",
        mealGroup: meal,
        source: "usda",
        quantity: 1,
        servingUnitId: SERVING_UNIT_ID,
        nutritionSnapshot,
        trustMetadata,
      });
    }

    const recent = await repo.listRecentFoods(5);
    expect(recent).toHaveLength(1);
    expect(recent[0]?.foodName).toBe("Oatmeal");
  });

  test("copyMealFromDate creates new entries with new ids", async () => {
    const { store, repo } = createTestRepo();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    await repo.createFoodLogEntry({
      userId: USER_ID,
      localDate: "2026-06-29",
      mealGroup: "breakfast",
      source: "usda",
      quantity: 1,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot,
      trustMetadata,
    });

    const copied = await repo.copyMealFromDate({
      userId: USER_ID,
      sourceDate: "2026-06-29",
      sourceMealGroup: "breakfast",
      targetDate: "2026-06-30",
    });

    expect(copied).toHaveLength(1);
    expect(copied[0]?.localDate).toBe("2026-06-30");
    const sourceDay = await repo.listDiaryDay("2026-06-29");
    expect(sourceDay.entries[0]?.id).not.toBe(copied[0]?.id);
  });
});
