import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import {
  AnalyticsEvents,
  trackEvent,
} from "@diet-app/analytics";
import type { WeeklyProgressSummary, WeightUnit } from "@diet-app/domain";
import { Button, Input, ProgressBar, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";
import { apiClient } from "../../lib/api-client";
import { localDateString } from "../../lib/food-log-helpers";
import {
  buildWeeklySummary,
  ensureProgressRuntime,
  loadWeeklyDayTotals,
  summarizeWeightTrend,
} from "../../lib/progress-helpers";
import {
  markTrustSurveyAnswered,
  shouldShowTrustSurvey,
} from "../../lib/trust-metrics";

type GoalSummary = {
  targetCalories?: number;
  proteinTargetGrams?: number;
  gentleMode?: boolean;
  calorieDisplayMode?: "normal" | "weekly" | "hidden";
};

type WeightRow = {
  id: string;
  localDate: string;
  weight: number;
  unit: WeightUnit;
};

export default function ProgressScreen() {
  const [summary, setSummary] = useState<WeeklyProgressSummary | null>(null);
  const [weightRows, setWeightRows] = useState<WeightRow[]>([]);
  const [weightTrendCopy, setWeightTrendCopy] = useState("No weight check-ins yet.");
  const [unit, setUnit] = useState<WeightUnit>("lb");
  const [weightInput, setWeightInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSurvey, setShowSurvey] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const reload = useCallback(async (uid: string, goals: GoalSummary) => {
    const runtime = await ensureProgressRuntime(uid);
    const days = await loadWeeklyDayTotals(runtime.repo);
    const nextSummary = buildWeeklySummary(days, {
      targetCalories: goals.targetCalories,
      proteinTargetGrams: goals.proteinTargetGrams,
      gentleMode: goals.gentleMode ?? false,
      calorieDisplayMode: goals.calorieDisplayMode ?? "normal",
    });
    setSummary(nextSummary);

    const checkIns = await runtime.weightRepo.listWeightCheckIns();
    setWeightRows(
      checkIns.map((row) => ({
        id: row.id,
        localDate: row.localDate,
        weight: row.weight,
        unit: row.unit,
      })),
    );
    const trend = summarizeWeightTrend(checkIns);
    setWeightTrendCopy(trend.copy);
    if (checkIns[0]?.unit) setUnit(checkIns[0].unit);

    trackEvent(AnalyticsEvents.WEEKLY_PROGRESS_VIEWED, {
      loggedDaysCount: nextSummary.loggedDaysCount,
      gentleMode: nextSummary.gentleMode,
      hasWeightTrend: trend.pointCount >= 2,
      calorieDisplayMode: goals.calorieDisplayMode ?? "normal",
    });

    setShowSurvey(await shouldShowTrustSurvey(5));
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .getMe()
      .then(async (profile) => {
        if (!active) return;
        const goalProfile = (profile.goalProfile ?? {}) as GoalSummary;
        setUserId(profile.user.id);
        await reload(profile.user.id, goalProfile);
      })
      .catch(() => {
        if (active) setError("Could not load progress while offline.");
      });
    return () => {
      active = false;
    };
  }, [reload]);

  async function saveWeight() {
    if (!userId) return;
    const parsed = Number(weightInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a positive weight.");
      return;
    }

    setError(null);
    const runtime = await ensureProgressRuntime(userId);
    if (editingId) {
      await runtime.weightRepo.updateWeightCheckIn(editingId, {
        weight: parsed,
        unit,
        localDate: localDateString(),
      });
    } else {
      await runtime.weightRepo.createWeightCheckIn({
        userId,
        localDate: localDateString(),
        weight: parsed,
        unit,
      });
    }
    setWeightInput("");
    setEditingId(null);
    const profile = await apiClient.getMe();
    await reload(userId, (profile.goalProfile ?? {}) as GoalSummary);
  }

  async function deleteWeight(id: string) {
    if (!userId) return;
    const runtime = await ensureProgressRuntime(userId);
    await runtime.weightRepo.deleteWeightCheckIn(id);
    const profile = await apiClient.getMe();
    await reload(userId, (profile.goalProfile ?? {}) as GoalSummary);
  }

  async function answerTrustSurvey(rating: number) {
    trackEvent(AnalyticsEvents.TRUST_SURVEY_ANSWERED, { rating });
    await markTrustSurveyAnswered();
    setShowSurvey(false);
  }

  const loggedProgress = summary ? Math.min(1, summary.loggedDaysCount / 7) : 0;

  return (
    <ScreenShell>
      <Text variant="title">Progress</Text>
      <Text variant="body">Weekly patterns from days you logged — missing days are not failures.</Text>

      {!summary || summary.copy.emptyState ? (
        <Text variant="body">
          {summary?.copy.emptyState ?? "No data yet. Log a meal to start seeing weekly patterns."}
        </Text>
      ) : (
        <View style={{ gap: 16 }}>
          {summary.showCalories ? (
            <View style={{ gap: 4 }}>
              <Text variant="label">Your weekly average</Text>
              <Text variant="body">{summary.copy.calorieAverage}</Text>
              <Text variant="caption">{summary.goalComparison.copy}</Text>
            </View>
          ) : null}

          <View style={{ gap: 4 }}>
            <Text variant="label">Protein consistency</Text>
            <Text variant="body">{summary.copy.proteinConsistency}</Text>
          </View>

          <View style={{ gap: 4 }}>
            <Text variant="label">{summary.gentleMode ? "Protein focus" : "Macro breakdown"}</Text>
            <Text variant="body">{summary.copy.macros}</Text>
          </View>

          <View style={{ gap: 4 }}>
            <Text variant="label">Logged days</Text>
            <Text variant="body">{summary.copy.loggedDays}</Text>
            <ProgressBar progress={loggedProgress} label="Days logged this week" showPercentage />
          </View>
        </View>
      )}

      <View style={{ gap: 8, marginTop: 16 }}>
        <Text variant="label">Weight trend</Text>
        <Text variant="body">{weightTrendCopy}</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            label="lb"
            variant={unit === "lb" ? "default" : "outline"}
            onPress={() => setUnit("lb")}
          />
          <Button
            label="kg"
            variant={unit === "kg" ? "default" : "outline"}
            onPress={() => setUnit("kg")}
          />
        </View>
        <Input
          label={editingId ? "Edit weight" : "Add weight check-in"}
          value={weightInput}
          onChangeText={setWeightInput}
          keyboardType="decimal-pad"
        />
        <Button
          label={editingId ? "Save changes" : "Save check-in"}
          onPress={() => void saveWeight()}
        />
        {weightRows.map((row) => (
          <View key={row.id} style={{ gap: 4 }}>
            <Text variant="caption">
              {row.localDate}: {row.weight} {row.unit}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                label="Edit"
                variant="ghost"
                onPress={() => {
                  setEditingId(row.id);
                  setWeightInput(String(row.weight));
                  setUnit(row.unit);
                }}
              />
              <Button label="Delete" variant="ghost" onPress={() => void deleteWeight(row.id)} />
            </View>
          </View>
        ))}
      </View>

      {showSurvey ? (
        <View style={{ gap: 8, marginTop: 16 }}>
          <Text variant="label">How much do you trust the numbers in this app?</Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {[1, 2, 3, 4, 5].map((rating) => (
              <Button
                key={rating}
                label={String(rating)}
                variant="outline"
                onPress={() => void answerTrustSurvey(rating)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {error ? <Text variant="caption">{error}</Text> : null}
    </ScreenShell>
  );
}
