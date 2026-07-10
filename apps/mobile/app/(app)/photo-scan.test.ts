import { describe, expect, test } from "bun:test";
import {
  confidenceWarning,
  removeDraftItem,
  updateDraftQuantity,
} from "../../lib/ai-scan-helpers";

describe("photo scan draft flow", () => {
  const item = {
    name: "Soup",
    estimatedQuantity: 1,
    estimatedServingUnit: "cup",
    estimatedMacros: {
      calories: 180,
      proteinGrams: 8,
      carbohydrateGrams: 20,
      fatGrams: 6,
    },
    confidence: "low" as const,
    uncertaintyNote: "Portion size unclear",
  };

  test("supports edit, remove, and low-confidence warning", () => {
    const edited = updateDraftQuantity([item], 0, 1.5);
    expect(edited[0]?.estimatedQuantity).toBe(1.5);
    expect(removeDraftItem(edited, 0)).toHaveLength(0);
    expect(confidenceWarning(item)).toContain("Portion size unclear");
  });
});
