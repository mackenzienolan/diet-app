import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { foodServingUnitId } from "@diet-app/domain";
import { createDiaryRepository } from "@diet-app/sync";
import { createLocalStore, type LocalSchema } from "@diet-app/sync/local";
import { buildWeeklySummary, loadWeeklyDayTotals } from "./progress-helpers";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const DEVICE_ID = "22222222-2222-4222-8222-222222222222";
const SERVING_UNIT_ID = foodServingUnitId("33333333-3333-4333-8333-333333333333");
const NOW = "2026-07-01T12:00:00.000Z";

describe("progress helpers", () => {
  test("loads weekly diary totals into a progress summary", async () => {
    const sqlite = new Database(":memory:");
    const db = drizzle(sqlite) as BunSQLiteDatabase<LocalSchema>;
    const store = createLocalStore(db);
    const repo = createDiaryRepository(store);
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    await repo.createFoodLogEntry({
      userId: USER_ID,
      localDate: "2026-07-01",
      mealGroup: "lunch",
      source: "usda",
      quantity: 1,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot: {
        servingQuantity: 1,
        servingUnit: { id: SERVING_UNIT_ID, name: "serving" },
        macros: {
          calories: 500,
          proteinGrams: 40,
          carbohydrateGrams: 40,
          fatGrams: 15,
        },
        capturedAt: NOW,
        foodName: "Chicken bowl",
      },
      trustMetadata: {
        sourceType: "usda",
        importedAt: NOW,
        confidence: "high",
        verificationLevel: "public_database",
      },
    });

    const days = await loadWeeklyDayTotals(repo, "2026-07-01");
    expect(days).toHaveLength(1);

    const normal = buildWeeklySummary(
      days,
      { targetCalories: 2000, proteinTargetGrams: 120, gentleMode: false },
      "2026-07-01",
    );
    expect(normal.copy.loggedDays).toBe("Logged 1 day this week");
    expect(normal.showCalories).toBe(true);

    const gentle = buildWeeklySummary(
      days,
      { targetCalories: 2000, proteinTargetGrams: 120, gentleMode: true },
      "2026-07-01",
    );
    expect(gentle.showCalories).toBe(false);
    expect(gentle.copy.macros).toContain("Protein focus");

    const empty = buildWeeklySummary([], { gentleMode: false }, "2026-07-01");
    expect(empty.copy.emptyState).toContain("No data yet");
  });
});
