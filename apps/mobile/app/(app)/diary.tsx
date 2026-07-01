import { useCallback, useEffect, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import { Link, router } from "expo-router";
import { AnalyticsEvents, trackFoodLogEvent } from "@diet-app/analytics";
import {
  Button,
  CalorieRange,
  MacroRow,
  NoFoodsLoggedTodayEmptyState,
  OfflineStatusBadge,
  SyncStatusBanner,
  Text,
} from "@diet-app/ui";
import type { MealGroup } from "@diet-app/domain";
import type { DiaryDay, SyncServiceState } from "@diet-app/sync";
import { ScreenShell } from "../../components/ScreenShell";
import {
  afterDiaryMutation,
  ensureDiaryRuntime,
  onAppForeground,
  subscribeSyncState,
} from "../../lib/diary-runtime";
import { localDateString, mealGroupLabel, MEAL_GROUPS, shiftLocalDate } from "../../lib/food-log-helpers";
import { apiClient } from "../../lib/api-client";

type GoalSummary = {
  targetCalories?: number;
  proteinTargetGrams?: number;
  gentleMode?: boolean;
};

export default function DiaryScreen() {
  const [selectedDate, setSelectedDate] = useState(localDateString());
  const [userId, setUserId] = useState<string | null>(null);
  const [goal, setGoal] = useState<GoalSummary>({});
  const [dayEntries, setDayEntries] = useState<DiaryDay | null>(null);
  const [syncState, setSyncState] = useState<SyncServiceState>({
    status: "idle",
    lastError: null,
    lastSyncedAt: null,
    pendingCount: 0,
  });
  const [isOffline, setIsOffline] = useState(false);
  const [computedTotals, setComputedTotals] = useState({
    calories: 0,
    proteinGrams: 0,
    carbohydrateGrams: 0,
    fatGrams: 0,
    entryCount: 0,
  });

  const loadDay = useCallback(async (date: string, uid: string) => {
    const runtime = await ensureDiaryRuntime(uid);
    const day = await runtime.repo.listDiaryDay(date);
    setDayEntries(day);
    setComputedTotals(runtime.repo.calculateDiaryTotals(day.entries));
  }, []);

  useEffect(() => {
    let active = true;

    apiClient
      .getMe()
      .then(async (profile) => {
        if (!active) return;
        setUserId(profile.user.id);
        const goalProfile = profile.goalProfile as GoalSummary | null;
        setGoal({
          targetCalories: goalProfile?.targetCalories ?? 2000,
          proteinTargetGrams: goalProfile?.proteinTargetGrams ?? 120,
          gentleMode: goalProfile?.gentleMode ?? false,
        });
        await loadDay(selectedDate, profile.user.id);
        onAppForeground(profile.user.id);
      })
      .catch(() => {
        if (active) setIsOffline(true);
      });

    const unsubscribe = subscribeSyncState((state) => {
      setSyncState(state);
      setIsOffline(state.status === "offline");
    });

    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active" && userId) {
        onAppForeground(userId);
      }
    });

    return () => {
      active = false;
      unsubscribe();
      subscription.remove();
    };
  }, [loadDay, selectedDate, userId]);

  useEffect(() => {
    if (userId) {
      void loadDay(selectedDate, userId);
    }
  }, [selectedDate, userId, loadDay]);

  const gentleMode = goal.gentleMode ?? false;
  const hasEntries = (dayEntries?.entries.length ?? 0) > 0;

  async function handleDelete(entryId: string) {
    if (!userId) return;
    const runtime = await ensureDiaryRuntime(userId);
    await runtime.repo.deleteFoodLogEntry(entryId);
    trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_DELETED, { mealGroup: "custom" });
    await afterDiaryMutation(userId, { offline: isOffline });
    await loadDay(selectedDate, userId);
  }

  return (
    <ScreenShell>
      <Text variant="title">Diary</Text>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Button
          label="◀"
          variant="ghost"
          onPress={() => setSelectedDate(shiftLocalDate(selectedDate, -1))}
        />
        <Text variant="body">{selectedDate}</Text>
        <Button
          label="▶"
          variant="ghost"
          onPress={() => setSelectedDate(shiftLocalDate(selectedDate, 1))}
        />
        <Button label="Today" variant="outline" onPress={() => setSelectedDate(localDateString())} />
      </View>

      <OfflineStatusBadge isOffline={isOffline} />
      <SyncStatusBanner status={syncState.status} pendingCount={syncState.pendingCount} />

      {!gentleMode ? (
        <CalorieRange current={Math.round(computedTotals.calories)} target={goal.targetCalories ?? 2000} />
      ) : (
        <Text variant="body">Consistency today: {computedTotals.entryCount} items logged</Text>
      )}

      <MacroRow
        label={gentleMode ? "Protein (focus)" : "Protein"}
        currentGrams={Math.round(computedTotals.proteinGrams)}
        targetGrams={goal.proteinTargetGrams ?? 120}
      />
      {!gentleMode ? (
        <MacroRow label="Carbs" currentGrams={Math.round(computedTotals.carbohydrateGrams)} />
      ) : null}
      {!gentleMode ? (
        <MacroRow label="Fat" currentGrams={Math.round(computedTotals.fatGrams)} />
      ) : null}

      {!hasEntries ? <NoFoodsLoggedTodayEmptyState onAddFood={() => router.push("/(app)/add-food")} /> : null}

      {MEAL_GROUPS.map((meal) => {
        const entries = dayEntries?.byMeal[meal as MealGroup] ?? [];
        return (
          <View key={meal} style={{ gap: 8, marginTop: 12 }}>
            <Text variant="label">{mealGroupLabel(meal)}</Text>
            {entries.length === 0 ? (
              <Text variant="caption">Nothing logged yet for {mealGroupLabel(meal).toLowerCase()}.</Text>
            ) : (
              entries.map((entry) => {
                const snapshot = entry.nutritionSnapshot as {
                  foodName: string;
                  macros: { calories: number; proteinGrams: number };
                };
                return (
                  <Pressable
                    key={entry.id}
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: "/(app)/edit-entry",
                        params: { entryId: entry.id, date: selectedDate },
                      })
                    }
                    style={{ paddingVertical: 8, gap: 4 }}
                  >
                    <Text variant="body">{snapshot.foodName}</Text>
                    <Text variant="caption">
                      {entry.quantity} serving · {Math.round(snapshot.macros.calories * entry.quantity)} cal
                      {gentleMode
                        ? ` · ${Math.round(snapshot.macros.proteinGrams * entry.quantity)}g protein`
                        : ""}
                    </Text>
                    <Button
                      label="Delete"
                      variant="ghost"
                      onPress={() => void handleDelete(entry.id)}
                    />
                  </Pressable>
                );
              })
            )}
            <Link
              href={{ pathname: "/(app)/add-food", params: { mealGroup: meal, date: selectedDate } }}
              asChild
            >
              <Button label={`Add to ${mealGroupLabel(meal).toLowerCase()}`} variant="outline" />
            </Link>
          </View>
        );
      })}

      <View style={{ gap: 8, marginTop: 16 }}>
        <Link href={{ pathname: "/(app)/quick-add", params: { date: selectedDate } }} asChild>
          <Button label="Quick add calories" variant="outline" />
        </Link>
        <Link href="/(app)/add-food" asChild>
          <Button label="Search or scan" />
        </Link>
      </View>
    </ScreenShell>
  );
}
