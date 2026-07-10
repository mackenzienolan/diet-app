import { useMemo, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import type { FoodSearchResult } from "@diet-app/api-client";
import { AnalyticsEvents, trackFoodLogEvent } from "@diet-app/analytics";
import { Button, Input, NutritionSummary, Text } from "@diet-app/ui";
import type { ConfidenceLabel, FoodSourceType, MealGroup } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import { afterDiaryMutation, ensureDiaryRuntime } from "../../lib/diary-runtime";
import {
  buildNutritionSnapshotFromSearchResult,
  buildTrustMetadataFromSearchResult,
  localDateString,
  MEAL_GROUPS,
  mealGroupLabel,
} from "../../lib/food-log-helpers";
import { markFoodLoggedForTrustMetrics } from "../../lib/trust-metrics";
import { ScreenShell } from "../../components/ScreenShell";

export default function LogFoodScreen() {
  const params = useLocalSearchParams<{
    foodJson?: string;
    source?: string;
    mealGroup?: string;
    date?: string;
  }>();

  const food = useMemo(() => {
    if (!params.foodJson) return null;
    return JSON.parse(params.foodJson) as FoodSearchResult;
  }, [params.foodJson]);

  const [mealGroup, setMealGroup] = useState<MealGroup>((params.mealGroup as MealGroup) ?? "snack");
  const [quantity, setQuantity] = useState("1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const date = params.date ?? localDateString();
  const source = params.source ?? "search";

  if (!food) {
    return (
      <ScreenShell>
        <Text variant="body">Food details are missing.</Text>
        <Button label="Back" variant="ghost" onPress={() => router.back()} />
      </ScreenShell>
    );
  }

  const selectedFood = food;

  const parsedQuantity = Number(quantity);
  const preview = buildNutritionSnapshotFromSearchResult(
    selectedFood,
    parsedQuantity > 0 ? parsedQuantity : 1,
  );

  async function saveEntry(offline = false) {
    setSaving(true);
    setError(null);
    trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_STARTED, {
      sourceType: selectedFood.sourceType,
      mealGroup,
    });

    try {
      const profile = await apiClient.getMe();
      const runtime = await ensureDiaryRuntime(profile.user.id);
      const qty = parsedQuantity > 0 ? parsedQuantity : 1;

      await runtime.repo.createFoodLogEntry({
        userId: profile.user.id,
        localDate: date,
        mealGroup,
        source: selectedFood.sourceType,
        foodItemId: selectedFood.id,
        quantity: qty,
        servingUnitId: preview.servingUnit.id,
        nutritionSnapshot: buildNutritionSnapshotFromSearchResult(selectedFood, qty),
        trustMetadata: buildTrustMetadataFromSearchResult(selectedFood),
      });

      const savedEvent =
        source === "barcode" ? AnalyticsEvents.BARCODE_FOOD_LOGGED : AnalyticsEvents.SEARCH_FOOD_LOGGED;
      trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_SAVED, {
        sourceType: selectedFood.sourceType,
        mealGroup,
        confidenceLabel: selectedFood.confidence,
      });
      trackFoodLogEvent(savedEvent, { sourceType: selectedFood.sourceType, mealGroup });

      const { isFirst } = await markFoodLoggedForTrustMetrics();
      if (isFirst) {
        trackFoodLogEvent(AnalyticsEvents.FIRST_FOOD_LOGGED, {
          sourceType: selectedFood.sourceType,
          mealGroup,
        });
      }

      await afterDiaryMutation(profile.user.id, { offline });
      router.replace("/(app)/diary");
    } catch {
      setError("Could not save this entry. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScreenShell>
      <Text variant="title">Log food</Text>
      <Text variant="body">{selectedFood.name}</Text>
      {selectedFood.brand ? <Text variant="caption">{selectedFood.brand}</Text> : null}

      <Input
        label="Quantity"
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
      />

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

      <NutritionSummary
        calories={preview.macros.calories}
        proteinGrams={preview.macros.proteinGrams}
        carbsGrams={preview.macros.carbohydrateGrams}
        fatGrams={preview.macros.fatGrams}
        sourceType={selectedFood.sourceType as FoodSourceType}
        confidence={selectedFood.confidence as ConfidenceLabel}
      />

      {error ? <Text variant="caption">{error}</Text> : null}

      <Button label={saving ? "Saving…" : "Save to diary"} onPress={() => saveEntry(false)} disabled={saving} />
      <Button
        label="Save offline (test)"
        variant="outline"
        onPress={() => saveEntry(true)}
        disabled={saving}
      />
    </ScreenShell>
  );
}
