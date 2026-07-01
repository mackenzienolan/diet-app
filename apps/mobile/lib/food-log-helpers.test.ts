import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildManualQuickAddSnapshot,
  buildNutritionSnapshotFromSearchResult,
  localDateString,
  shiftLocalDate,
} from "./food-log-helpers";

describe("food log helpers", () => {
  test("buildNutritionSnapshotFromSearchResult scales macros", () => {
    const snapshot = buildNutritionSnapshotFromSearchResult(
      {
        id: "550e8400-e29b-41d4-a716-446655440030",
        name: "Apple",
        sourceType: "usda",
        confidence: "high",
        verificationLevel: "public_database",
        sourceLabel: "USDA",
        sourceHelpText: "USDA",
        servingSummary: "1 cup",
        macros: {
          calories: 100,
          proteinGrams: 1,
          carbohydrateGrams: 20,
          fatGrams: 0,
        },
      },
      2,
    );

    expect(snapshot.macros.calories).toBe(200);
    expect(snapshot.foodName).toBe("Apple");
  });

  test("buildManualQuickAddSnapshot supports calorie-only quick add", () => {
    const snapshot = buildManualQuickAddSnapshot({ label: "Snack", calories: 150 });
    expect(snapshot.macros.calories).toBe(150);
    expect(snapshot.macros.proteinGrams).toBe(0);
  });

  test("buildManualQuickAddSnapshot supports macro quick add", () => {
    const snapshot = buildManualQuickAddSnapshot({
      label: "Protein shake",
      calories: 220,
      proteinGrams: 30,
      carbohydrateGrams: 8,
      fatGrams: 4,
    });
    expect(snapshot.macros.proteinGrams).toBe(30);
    expect(snapshot.macros.carbohydrateGrams).toBe(8);
  });

  test("local date helpers shift days", () => {
    expect(shiftLocalDate("2026-06-30", 1)).toBe("2026-07-01");
    expect(localDateString(new Date("2026-06-30T15:00:00.000Z"))).toBe("2026-06-30");
  });
});

describe("diary screens", () => {
  test("diary screen includes meal groups and sync banner", () => {
    const diary = readFileSync(join(import.meta.dir, "../app/(app)/diary.tsx"), "utf8");
    expect(diary).toContain("SyncStatusBanner");
    expect(diary).toContain("MEAL_GROUPS");
    expect(diary).toContain("gentleMode");
  });

  test("quick add screen requires calories field", () => {
    const quickAdd = readFileSync(join(import.meta.dir, "../app/(app)/quick-add.tsx"), "utf8");
    expect(quickAdd).toContain("manual_quick_add");
    expect(quickAdd).toContain("Calories are required");
  });
});
