import type { FoodSearchResult } from "@diet-app/api-client";
import type { ConfidenceLabel, FoodSourceType, MealGroup, NutritionSnapshot } from "@diet-app/domain";
import { foodServingUnitId } from "@diet-app/domain";

export function localDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function shiftLocalDate(date: string, days: number): string {
  const next = new Date(`${date}T12:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return localDateString(next);
}

export function buildNutritionSnapshotFromSearchResult(
  food: FoodSearchResult,
  quantity = 1,
): NutritionSnapshot {
  const servingUnitId = foodServingUnitId(crypto.randomUUID());
  return {
    servingQuantity: quantity,
    servingUnit: {
      id: servingUnitId,
      name: food.servingSummary.split(" ")[1] ?? "serving",
    },
    macros: {
      calories: food.macros.calories * quantity,
      proteinGrams: food.macros.proteinGrams * quantity,
      carbohydrateGrams: food.macros.carbohydrateGrams * quantity,
      fatGrams: food.macros.fatGrams * quantity,
    },
    capturedAt: new Date().toISOString(),
    foodName: food.name,
    brand: food.brand,
  };
}

export function buildTrustMetadataFromSearchResult(food: FoodSearchResult) {
  return {
    sourceType: food.sourceType as FoodSourceType,
    sourceExternalId: food.id,
    importedAt: new Date().toISOString(),
    confidence: food.confidence as ConfidenceLabel,
    verificationLevel: food.verificationLevel,
  };
}

export function buildManualQuickAddSnapshot(input: {
  label: string;
  calories: number;
  proteinGrams?: number;
  carbohydrateGrams?: number;
  fatGrams?: number;
}): NutritionSnapshot {
  const servingUnitId = foodServingUnitId(crypto.randomUUID());
  return {
    servingQuantity: 1,
    servingUnit: { id: servingUnitId, name: "serving" },
    macros: {
      calories: input.calories,
      proteinGrams: input.proteinGrams ?? 0,
      carbohydrateGrams: input.carbohydrateGrams ?? 0,
      fatGrams: input.fatGrams ?? 0,
    },
    capturedAt: new Date().toISOString(),
    foodName: input.label || "Quick add",
  };
}

export function manualQuickAddTrustMetadata() {
  return {
    sourceType: "manual_quick_add" as const,
    importedAt: new Date().toISOString(),
    confidence: "unknown" as const,
    verificationLevel: "estimated" as const,
  };
}

export const MEAL_GROUPS: MealGroup[] = ["breakfast", "lunch", "dinner", "snack"];

export function mealGroupLabel(meal: MealGroup): string {
  return meal.charAt(0).toUpperCase() + meal.slice(1);
}
