import { describe, expect, test } from "bun:test";
import type { AiDetectedFoodDraft } from "@diet-app/domain";
import {
  buildNutritionSnapshotFromDraft,
  buildTrustMetadataFromDraft,
  confidenceWarning,
  formatEstimatedCalories,
  removeDraftItem,
  updateDraftQuantity,
} from "./ai-scan-helpers";

const sampleItem: AiDetectedFoodDraft = {
  name: "Mixed salad",
  estimatedQuantity: 1,
  estimatedServingUnit: "bowl",
  estimatedMacros: {
    calories: 320,
    proteinGrams: 12,
    carbohydrateGrams: 18,
    fatGrams: 22,
  },
  calorieRange: { min: 260, max: 380 },
  confidence: "medium",
  uncertaintyNote: "Dressing amount is estimated",
};

describe("ai scan helpers", () => {
  test("builds nutrition snapshot with estimated label semantics", () => {
    const snapshot = buildNutritionSnapshotFromDraft(sampleItem, 2);
    expect(snapshot.foodName).toBe("Mixed salad");
    expect(snapshot.macros.calories).toBe(640);
  });

  test("builds ai_estimate trust metadata", () => {
    const trust = buildTrustMetadataFromDraft(sampleItem);
    expect(trust.sourceType).toBe("ai_estimate");
    expect(trust.verificationLevel).toBe("estimated");
  });

  test("updates and removes draft items", () => {
    const updated = updateDraftQuantity([sampleItem], 0, 1.5);
    expect(updated[0]?.estimatedQuantity).toBe(1.5);
    expect(removeDraftItem([sampleItem], 0)).toHaveLength(0);
  });

  test("shows confidence warnings", () => {
    expect(confidenceWarning(sampleItem)).toContain("Estimated");
    expect(
      confidenceWarning({
        ...sampleItem,
        confidence: "low",
        uncertaintyNote: "Hard to see portions",
      }),
    ).toContain("Hard to see portions");
  });

  test("formats calorie range copy", () => {
    expect(formatEstimatedCalories(sampleItem)).toContain("260");
    expect(formatEstimatedCalories({ ...sampleItem, calorieRange: undefined })).toContain("320");
  });
});
