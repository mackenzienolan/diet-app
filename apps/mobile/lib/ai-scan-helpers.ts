import type { AiDetectedFoodDraft, MealGroup, NutritionSnapshot } from "@diet-app/domain";
import { foodServingUnitId } from "@diet-app/domain";

export function buildNutritionSnapshotFromDraft(
  item: AiDetectedFoodDraft,
  quantity = item.estimatedQuantity,
): NutritionSnapshot {
  const scale = quantity / item.estimatedQuantity;
  const servingUnitId = foodServingUnitId(crypto.randomUUID());
  return {
    servingQuantity: quantity,
    servingUnit: {
      id: servingUnitId,
      name: item.estimatedServingUnit,
    },
    macros: {
      calories: item.estimatedMacros.calories * scale,
      proteinGrams: item.estimatedMacros.proteinGrams * scale,
      carbohydrateGrams: item.estimatedMacros.carbohydrateGrams * scale,
      fatGrams: item.estimatedMacros.fatGrams * scale,
    },
    capturedAt: new Date().toISOString(),
    foodName: item.name,
  };
}

export function buildTrustMetadataFromDraft(item: AiDetectedFoodDraft, scanId?: string) {
  return {
    sourceType: "ai_estimate" as const,
    sourceExternalId: item.matchedFoodItemId ?? scanId ?? `ai-estimate:${item.name}`,
    importedAt: new Date().toISOString(),
    confidence: item.confidence,
    verificationLevel: "estimated" as const,
  };
}

export function updateDraftQuantity(
  items: AiDetectedFoodDraft[],
  index: number,
  quantity: number,
): AiDetectedFoodDraft[] {
  return items.map((item, itemIndex) =>
    itemIndex === index ? { ...item, estimatedQuantity: quantity } : item,
  );
}

export function removeDraftItem(items: AiDetectedFoodDraft[], index: number): AiDetectedFoodDraft[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}

export function confidenceWarning(item: AiDetectedFoodDraft): string | null {
  if (item.confidence === "low") {
    return item.uncertaintyNote ?? "This estimate is uncertain — review before saving.";
  }
  if (item.confidence === "medium") {
    return "Estimated values — tap to adjust before saving.";
  }
  return null;
}

export function formatEstimatedCalories(item: AiDetectedFoodDraft): string {
  if (item.calorieRange) {
    return `Estimated ${Math.round(item.calorieRange.min)}–${Math.round(item.calorieRange.max)} cal`;
  }
  return `Estimated ${Math.round(item.estimatedMacros.calories)} cal`;
}

export function defaultMealGroupFromParams(value?: string): MealGroup {
  if (value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack") {
    return value;
  }
  return "snack";
}
