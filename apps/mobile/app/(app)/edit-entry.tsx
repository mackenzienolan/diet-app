import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AnalyticsEvents, trackFoodLogEvent } from "@diet-app/analytics";
import { Button, Input, Text } from "@diet-app/ui";
import type { MealGroup, NutritionSnapshot } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import { afterDiaryMutation, ensureDiaryRuntime } from "../../lib/diary-runtime";
import { MEAL_GROUPS, mealGroupLabel } from "../../lib/food-log-helpers";
import { ScreenShell } from "../../components/ScreenShell";

export default function EditEntryScreen() {
  const params = useLocalSearchParams<{ entryId?: string; date?: string }>();
  const [quantity, setQuantity] = useState("1");
  const [mealGroup, setMealGroup] = useState<MealGroup>("snack");
  const [foodName, setFoodName] = useState("");
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!params.entryId) return;

    apiClient
      .getMe()
      .then(async (profile) => {
        setUserId(profile.user.id);
        const runtime = await ensureDiaryRuntime(profile.user.id);
        const entry = await runtime.store.getFoodLogEntry(params.entryId!);
        if (!entry) return;
        setQuantity(String(entry.quantity));
        setMealGroup(entry.mealGroup as MealGroup);
        const snapshot = entry.nutritionSnapshot as NutritionSnapshot;
        setFoodName(snapshot.foodName);
      })
      .finally(() => setLoading(false));
  }, [params.entryId]);

  async function saveChanges() {
    if (!userId || !params.entryId) return;
    const runtime = await ensureDiaryRuntime(userId);
    const entry = await runtime.store.getFoodLogEntry(params.entryId);
    if (!entry) return;

    const snapshot = entry.nutritionSnapshot as NutritionSnapshot;
    await runtime.repo.updateFoodLogEntry(params.entryId, {
      quantity: Number(quantity) || 1,
      mealGroup,
      nutritionSnapshot: snapshot,
    });

    trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_SAVED, {
      sourceType: entry.source,
      mealGroup,
    });
    await afterDiaryMutation(userId);
    router.replace("/(app)/diary");
  }

  async function deleteEntry() {
    if (!userId || !params.entryId) return;
    const runtime = await ensureDiaryRuntime(userId);
    await runtime.repo.deleteFoodLogEntry(params.entryId);
    trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_DELETED, { mealGroup });
    await afterDiaryMutation(userId);
    router.replace("/(app)/diary");
  }

  if (loading) {
    return (
      <ScreenShell>
        <Text variant="caption">Loading entry…</Text>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <Text variant="title">Edit entry</Text>
      <Text variant="body">{foodName}</Text>
      <Input label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />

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

      <Button label="Save changes" onPress={() => void saveChanges()} />
      <Button label="Delete entry" variant="outline" onPress={() => void deleteEntry()} />
    </ScreenShell>
  );
}
