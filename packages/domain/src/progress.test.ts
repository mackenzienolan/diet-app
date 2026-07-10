import { describe, expect, test } from "bun:test";
import {
  summarizeWeeklyProgress,
  summarizeWeightTrend,
  weekRangeContaining,
  type DayMacroTotals,
} from "./progress";

const fullWeek: DayMacroTotals[] = [
  {
    localDate: "2026-06-29",
    calories: 2000,
    proteinGrams: 130,
    carbohydrateGrams: 200,
    fatGrams: 60,
    entryCount: 3,
  },
  {
    localDate: "2026-06-30",
    calories: 2100,
    proteinGrams: 140,
    carbohydrateGrams: 210,
    fatGrams: 65,
    entryCount: 2,
  },
  {
    localDate: "2026-07-01",
    calories: 1900,
    proteinGrams: 120,
    carbohydrateGrams: 190,
    fatGrams: 55,
    entryCount: 4,
  },
  {
    localDate: "2026-07-02",
    calories: 2050,
    proteinGrams: 125,
    carbohydrateGrams: 205,
    fatGrams: 62,
    entryCount: 2,
  },
  {
    localDate: "2026-07-03",
    calories: 1980,
    proteinGrams: 135,
    carbohydrateGrams: 198,
    fatGrams: 58,
    entryCount: 3,
  },
  {
    localDate: "2026-07-04",
    calories: 2200,
    proteinGrams: 110,
    carbohydrateGrams: 220,
    fatGrams: 70,
    entryCount: 2,
  },
  {
    localDate: "2026-07-05",
    calories: 2000,
    proteinGrams: 128,
    carbohydrateGrams: 200,
    fatGrams: 60,
    entryCount: 3,
  },
];

describe("weekRangeContaining", () => {
  test("returns Monday–Sunday for a mid-week date", () => {
    expect(weekRangeContaining("2026-07-01")).toEqual({
      weekStart: "2026-06-29",
      weekEnd: "2026-07-05",
    });
  });
});

describe("summarizeWeeklyProgress", () => {
  test("full week averages and protein consistency", () => {
    const summary = summarizeWeeklyProgress(
      fullWeek,
      { targetCalories: 2000, proteinTargetGrams: 120, gentleMode: false },
      "2026-07-01",
    );

    expect(summary.loggedDaysCount).toBe(7);
    expect(summary.weeklyCalorieAverage).toBeCloseTo(2032.857, 2);
    expect(summary.proteinConsistency).toBeCloseTo(6 / 7, 5);
    expect(summary.copy.loggedDays).toBe("Logged 7 days this week");
    expect(summary.copy.calorieAverage).toContain("Your weekly average");
    expect(summary.goalComparison.calories).toBe("near");
    expect(summary.goalComparison.copy.toLowerCase()).not.toContain("blew");
    expect(summary.copy.emptyState).toBeNull();
  });

  test("partial week ignores missing days instead of treating them as failure", () => {
    const partial = fullWeek.slice(0, 3);
    const summary = summarizeWeeklyProgress(
      partial,
      { targetCalories: 2000, proteinTargetGrams: 120 },
      "2026-07-01",
    );

    expect(summary.loggedDaysCount).toBe(3);
    expect(summary.weeklyCalorieAverage).toBeCloseTo(2000, 5);
    expect(summary.proteinConsistency).toBe(1);
    expect(summary.copy.loggedDays).toBe("Logged 3 days this week");
  });

  test("no logs yields empty-state copy", () => {
    const summary = summarizeWeeklyProgress([], { targetCalories: 2000 }, "2026-07-01");
    expect(summary.loggedDaysCount).toBe(0);
    expect(summary.weeklyCalorieAverage).toBeNull();
    expect(summary.proteinConsistency).toBeNull();
    expect(summary.copy.emptyState).toBe(
      "No data yet. Log a meal to start seeing weekly patterns.",
    );
    expect(summary.goalComparison.calories).toBe("unavailable");
  });

  test("gentle mode hides calorie focus and simplifies macros", () => {
    const summary = summarizeWeeklyProgress(
      fullWeek.slice(0, 4),
      { targetCalories: 2000, proteinTargetGrams: 120, gentleMode: true },
      "2026-07-01",
    );

    expect(summary.gentleMode).toBe(true);
    expect(summary.showCalories).toBe(false);
    expect(summary.showDetailedMacros).toBe(false);
    expect(summary.copy.calorieAverage).toBe("Calorie averages are hidden");
    expect(summary.copy.macros).toContain("Protein focus");
    expect(summary.goalComparison.calories).toBe("hidden");
  });

  test("calorie-hidden mode suppresses calorie average and comparison", () => {
    const summary = summarizeWeeklyProgress(
      fullWeek.slice(0, 2),
      {
        targetCalories: 2000,
        proteinTargetGrams: 120,
        calorieDisplayMode: "hidden",
        gentleMode: false,
      },
      "2026-07-01",
    );

    expect(summary.showCalories).toBe(false);
    expect(summary.copy.calorieAverage).toBe("Calorie averages are hidden");
    expect(summary.goalComparison.calories).toBe("hidden");
    expect(summary.showDetailedMacros).toBe(true);
  });
});

describe("summarizeWeightTrend", () => {
  test("needs two points for a delta", () => {
    expect(summarizeWeightTrend([{ localDate: "2026-07-01", weight: 80, unit: "kg" }]).delta).toBeNull();
    const trend = summarizeWeightTrend([
      { localDate: "2026-07-01", weight: 80, unit: "kg" },
      { localDate: "2026-07-08", weight: 79.2, unit: "kg" },
    ]);
    expect(trend.delta).toBeCloseTo(-0.8, 5);
    expect(trend.copy).toContain("check-ins");
  });
});
