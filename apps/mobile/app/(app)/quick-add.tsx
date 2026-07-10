import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AnalyticsEvents, trackFoodLogEvent } from "@diet-app/analytics";
import { Button, Input, Text } from "@diet-app/ui";
import type { MealGroup } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import { afterDiaryMutation, ensureDiaryRuntime } from "../../lib/diary-runtime";
import {
  buildManualQuickAddSnapshot,
  localDateString,
  manualQuickAddTrustMetadata,
  MEAL_GROUPS,
  mealGroupLabel,
} from "../../lib/food-log-helpers";
import { markFoodLoggedForTrustMetrics } from "../../lib/trust-metrics";
import { ScreenShell } from "../../components/ScreenShell";

export default function QuickAddScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = params.date ?? localDateString();

  const [label, setLabel] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [mealGroup, setMealGroup] = useState<MealGroup>("snack");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveQuickAdd() {
    const calorieValue = Number(calories);
    if (!Number.isFinite(calorieValue) || calorieValue <= 0) {
      setError("Calories are required.");
      return;
    }

    setSaving(true);
    setError(null);
    trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_STARTED, { sourceType: "manual_quick_add", mealGroup });

    try {
      const profile = await apiClient.getMe();
      const runtime = await ensureDiaryRuntime(profile.user.id);
      const snapshot = buildManualQuickAddSnapshot({
        label: label || "Quick add",
        calories: calorieValue,
        proteinGrams: protein ? Number(protein) : undefined,
        carbohydrateGrams: carbs ? Number(carbs) : undefined,
        fatGrams: fat ? Number(fat) : undefined,
      });

      await runtime.repo.createFoodLogEntry({
        userId: profile.user.id,
        localDate: date,
        mealGroup,
        source: "manual_quick_add",
        quantity: 1,
        servingUnitId: snapshot.servingUnit.id,
        nutritionSnapshot: snapshot,
        trustMetadata: manualQuickAddTrustMetadata(),
      });

      trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_SAVED, {
        sourceType: "manual_quick_add",
        mealGroup,
        confidenceLabel: "unknown",
      });
      trackFoodLogEvent(AnalyticsEvents.MANUAL_QUICK_ADD_SAVED, { mealGroup });

      const { isFirst } = await markFoodLoggedForTrustMetrics();
      if (isFirst) {
        trackFoodLogEvent(AnalyticsEvents.FIRST_FOOD_LOGGED, {
          sourceType: "manual_quick_add",
          mealGroup,
        });
      }

      await afterDiaryMutation(profile.user.id);
      router.replace("/(app)/diary");
    } catch {
      setError("Could not save quick add.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenShell>
      <Text variant="title">Quick add</Text>
      <Text variant="body">Add calories quickly without creating a full food item.</Text>

      <Input label="Label (optional)" value={label} onChangeText={setLabel} placeholder="e.g. office snack" />
      <Input label="Calories" value={calories} onChangeText={setCalories} keyboardType="number-pad" />
      <Input label="Protein (g)" value={protein} onChangeText={setProtein} keyboardType="number-pad" />
      <Input label="Carbs (g)" value={carbs} onChangeText={setCarbs} keyboardType="number-pad" />
      <Input label="Fat (g)" value={fat} onChangeText={setFat} keyboardType="number-pad" />

      <View style={{ gap: 8 }}>
        <Text variant="label">Meal</Text>
        {MEAL_GROUPS.map((meal) => (
          <Button
            key={meal}
            label={mealGroupLabel(meal)}
            variant={mealGroup === meal ? "default" : "outline"}
            onPress={() => setMealGroup(meal)}
          />
        ))}
      </View>

      {error ? <Text variant="caption">{error}</Text> : null}
      <Button label={saving ? "Saving…" : "Save"} onPress={() => void saveQuickAdd()} disabled={saving} />
    </ScreenShell>
  );
}
