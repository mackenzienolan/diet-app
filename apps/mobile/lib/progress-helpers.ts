import type { DayMacroTotals, ProgressGoalsInput, WeeklyProgressSummary } from "@diet-app/domain";
import {
  summarizeWeeklyProgress,
  summarizeWeightTrend,
  weekRangeContaining,
} from "@diet-app/domain";
import type { DiaryRepository } from "@diet-app/sync";
import { localDateString } from "./food-log-helpers";

export async function loadWeeklyDayTotals(
  repo: DiaryRepository,
  anchorDate = localDateString(),
): Promise<DayMacroTotals[]> {
  const { weekStart, weekEnd } = weekRangeContaining(anchorDate);
  const days = await repo.listDiaryDaysInRange(weekStart, weekEnd);
  return days.map((day) => {
    const totals = repo.calculateDiaryTotals(day.entries);
    return {
      localDate: day.date,
      calories: totals.calories,
      proteinGrams: totals.proteinGrams,
      carbohydrateGrams: totals.carbohydrateGrams,
      fatGrams: totals.fatGrams,
      entryCount: totals.entryCount,
    };
  });
}

export function buildWeeklySummary(
  days: DayMacroTotals[],
  goals: ProgressGoalsInput,
  anchorDate = localDateString(),
): WeeklyProgressSummary {
  return summarizeWeeklyProgress(days, goals, anchorDate);
}

export { summarizeWeightTrend };

/** Lazy-loaded so unit tests can import progress helpers without Expo native modules. */
export async function ensureProgressRuntime(userId: string) {
  const { ensureDiaryRuntime } = await import("./diary-runtime");
  const { createWeightCheckInRepository } = await import("@diet-app/sync");
  const runtime = await ensureDiaryRuntime(userId);
  const weightRepo = createWeightCheckInRepository(runtime.store);
  return { ...runtime, weightRepo };
}
