import { z } from "zod";
import { calorieDisplayModeSchema } from "./entities";

/** One day's aggregated diary macros — missing days are omitted, not zero-filled. */
export const dayMacroTotalsSchema = z.object({
  localDate: z.string().date(),
  calories: z.number().nonnegative(),
  proteinGrams: z.number().nonnegative(),
  carbohydrateGrams: z.number().nonnegative(),
  fatGrams: z.number().nonnegative(),
  entryCount: z.number().int().nonnegative(),
});
export type DayMacroTotals = z.infer<typeof dayMacroTotalsSchema>;

export const progressGoalsSchema = z.object({
  targetCalories: z.number().positive().optional(),
  proteinTargetGrams: z.number().nonnegative().optional(),
  carbohydrateTargetGrams: z.number().nonnegative().optional(),
  fatTargetGrams: z.number().nonnegative().optional(),
  gentleMode: z.boolean().default(false),
  calorieDisplayMode: calorieDisplayModeSchema.default("normal"),
});
export type ProgressGoalsInput = z.input<typeof progressGoalsSchema>;
export type ProgressGoals = z.infer<typeof progressGoalsSchema>;

export type GoalComparisonTone = "near" | "below" | "above" | "unavailable" | "hidden";

export type WeeklyProgressSummary = {
  weekStart: string;
  weekEnd: string;
  loggedDaysCount: number;
  weeklyCalorieAverage: number | null;
  weeklyProteinAverage: number | null;
  weeklyCarbAverage: number | null;
  weeklyFatAverage: number | null;
  /** Share of logged days that met the protein target (0–1). Null when no target or no logs. */
  proteinConsistency: number | null;
  goalComparison: {
    calories: GoalComparisonTone;
    copy: string;
  };
  copy: {
    calorieAverage: string;
    proteinConsistency: string;
    loggedDays: string;
    macros: string;
    emptyState: string | null;
  };
  showCalories: boolean;
  showDetailedMacros: boolean;
  gentleMode: boolean;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Monday-start ISO week containing `anchorDate` (YYYY-MM-DD). */
export function weekRangeContaining(anchorDate: string): { weekStart: string; weekEnd: string } {
  const anchor = new Date(`${anchorDate}T12:00:00.000Z`);
  const day = anchor.getUTCDay(); // 0 Sun … 6 Sat
  const daysFromMonday = (day + 6) % 7;
  const monday = new Date(anchor.getTime() - daysFromMonday * MS_PER_DAY);
  const sunday = new Date(monday.getTime() + 6 * MS_PER_DAY);
  return {
    weekStart: monday.toISOString().slice(0, 10),
    weekEnd: sunday.toISOString().slice(0, 10),
  };
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function calorieComparison(
  averageCalories: number | null,
  targetCalories: number | undefined,
  showCalories: boolean,
): { calories: GoalComparisonTone; copy: string } {
  if (!showCalories) {
    return { calories: "hidden", copy: "Calorie details are hidden in your current display mode." };
  }
  if (averageCalories === null || targetCalories === undefined) {
    return {
      calories: "unavailable",
      copy: "Log a few days to compare your weekly average with your target.",
    };
  }

  const delta = averageCalories - targetCalories;
  const nearBand = Math.max(75, targetCalories * 0.08);

  if (Math.abs(delta) <= nearBand) {
    return {
      calories: "near",
      copy: "Your weekly average is close to your target.",
    };
  }
  if (delta < 0) {
    return {
      calories: "below",
      copy: "Your weekly average is below your target. That is information, not a judgment.",
    };
  }
  return {
    calories: "above",
    copy: "Your weekly average is above your target. That is information, not a judgment.",
  };
}

function buildCopy(input: {
  loggedDaysCount: number;
  weeklyCalorieAverage: number | null;
  proteinConsistency: number | null;
  weeklyProteinAverage: number | null;
  weeklyCarbAverage: number | null;
  weeklyFatAverage: number | null;
  showCalories: boolean;
  showDetailedMacros: boolean;
  gentleMode: boolean;
}): WeeklyProgressSummary["copy"] {
  if (input.loggedDaysCount === 0) {
    return {
      calorieAverage: "No data yet",
      proteinConsistency: "No data yet",
      loggedDays: "Logged 0 days this week",
      macros: "No data yet",
      emptyState: "No data yet. Log a meal to start seeing weekly patterns.",
    };
  }

  const calorieAverage = !input.showCalories
    ? "Calorie averages are hidden"
    : input.weeklyCalorieAverage === null
      ? "Your weekly average"
      : `Your weekly average: ${Math.round(input.weeklyCalorieAverage)} cal`;

  const proteinConsistency =
    input.proteinConsistency === null
      ? "Protein consistency"
      : `Protein consistency: ${Math.round(input.proteinConsistency * 100)}% of logged days`;

  const macros = input.gentleMode
    ? input.weeklyProteinAverage === null
      ? "Protein focus"
      : `Protein focus: ${round1(input.weeklyProteinAverage)}g average on logged days`
    : !input.showDetailedMacros
      ? "Macro details are simplified"
      : [
          input.weeklyProteinAverage === null ? null : `P ${round1(input.weeklyProteinAverage)}g`,
          input.weeklyCarbAverage === null ? null : `C ${round1(input.weeklyCarbAverage)}g`,
          input.weeklyFatAverage === null ? null : `F ${round1(input.weeklyFatAverage)}g`,
        ]
          .filter(Boolean)
          .join(" · ") || "Macro breakdown";

  return {
    calorieAverage,
    proteinConsistency,
    loggedDays: `Logged ${input.loggedDaysCount} day${input.loggedDaysCount === 1 ? "" : "s"} this week`,
    macros,
    emptyState: null,
  };
}

/**
 * Summarize a week of diary totals.
 * Only days with logs contribute to averages — missing days are not treated as failure.
 */
export function summarizeWeeklyProgress(
  days: DayMacroTotals[],
  goals: ProgressGoalsInput,
  anchorDate: string,
): WeeklyProgressSummary {
  const parsedGoals = progressGoalsSchema.parse(goals);
  const { weekStart, weekEnd } = weekRangeContaining(anchorDate);

  const inWeek = days.filter(
    (day) => day.localDate >= weekStart && day.localDate <= weekEnd && day.entryCount > 0,
  );

  const loggedDaysCount = inWeek.length;
  const weeklyCalorieAverage = average(inWeek.map((day) => day.calories));
  const weeklyProteinAverage = average(inWeek.map((day) => day.proteinGrams));
  const weeklyCarbAverage = average(inWeek.map((day) => day.carbohydrateGrams));
  const weeklyFatAverage = average(inWeek.map((day) => day.fatGrams));

  const proteinTarget = parsedGoals.proteinTargetGrams;
  const proteinConsistency =
    proteinTarget === undefined || loggedDaysCount === 0
      ? null
      : inWeek.filter((day) => day.proteinGrams >= proteinTarget).length / loggedDaysCount;

  const showCalories =
    !parsedGoals.gentleMode && parsedGoals.calorieDisplayMode !== "hidden";
  const showDetailedMacros = !parsedGoals.gentleMode;

  const goalComparison = calorieComparison(
    weeklyCalorieAverage,
    parsedGoals.targetCalories,
    showCalories,
  );

  return {
    weekStart,
    weekEnd,
    loggedDaysCount,
    weeklyCalorieAverage,
    weeklyProteinAverage,
    weeklyCarbAverage,
    weeklyFatAverage,
    proteinConsistency,
    goalComparison,
    copy: buildCopy({
      loggedDaysCount,
      weeklyCalorieAverage,
      proteinConsistency,
      weeklyProteinAverage,
      weeklyCarbAverage,
      weeklyFatAverage,
      showCalories,
      showDetailedMacros,
      gentleMode: parsedGoals.gentleMode,
    }),
    showCalories,
    showDetailedMacros,
    gentleMode: parsedGoals.gentleMode,
  };
}

/** Light weight trend when at least two check-ins exist. Does not infer medical outcomes. */
export function summarizeWeightTrend(
  checkIns: Array<{ localDate: string; weight: number; unit: "kg" | "lb" }>,
): {
  pointCount: number;
  unit: "kg" | "lb" | null;
  delta: number | null;
  copy: string;
} {
  const sorted = [...checkIns].sort((a, b) => a.localDate.localeCompare(b.localDate));
  if (sorted.length === 0) {
    return {
      pointCount: 0,
      unit: null,
      delta: null,
      copy: "No weight check-ins yet.",
    };
  }
  if (sorted.length === 1) {
    return {
      pointCount: 1,
      unit: sorted[0]!.unit,
      delta: null,
      copy: "Add another check-in to see a light trend.",
    };
  }

  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  const unit = last.unit;
  const firstWeight =
    first.unit === unit ? first.weight : unit === "kg" ? first.weight / 2.2046226218 : first.weight * 2.2046226218;
  const delta = round1(last.weight - firstWeight);

  return {
    pointCount: sorted.length,
    unit,
    delta,
    copy:
      delta === 0
        ? `Weight is steady across ${sorted.length} check-ins (${unit}).`
        : `Change across ${sorted.length} check-ins: ${delta > 0 ? "+" : ""}${delta} ${unit}.`,
  };
}
