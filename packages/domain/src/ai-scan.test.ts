import { describe, expect, test } from "bun:test";
import {
  aiDetectedFoodDraftSchema,
  aiScanResultSchema,
  createAiScanRequestSchema,
} from "./ai-scan";

const validMacros = {
  calories: 320,
  proteinGrams: 18,
  carbohydrateGrams: 28,
  fatGrams: 14,
};

describe("ai scan domain schemas", () => {
  test("accepts representative valid scan result", () => {
    const parsed = aiScanResultSchema.parse({
      items: [
        {
          name: "Grilled chicken salad",
          estimatedQuantity: 1,
          estimatedServingUnit: "bowl",
          estimatedMacros: validMacros,
          calorieRange: { min: 280, max: 360 },
          confidence: "medium",
          uncertaintyNote: "Dressing amount is estimated",
        },
      ],
      warnings: [],
    });
    expect(parsed.items[0]?.name).toBe("Grilled chicken salad");
  });

  test("rejects missing confidence on draft item", () => {
    const result = aiDetectedFoodDraftSchema.safeParse({
      name: "Mystery food",
      estimatedQuantity: 1,
      estimatedServingUnit: "serving",
      estimatedMacros: validMacros,
    });
    expect(result.success).toBe(false);
  });

  test("rejects low confidence without uncertainty note", () => {
    const result = aiDetectedFoodDraftSchema.safeParse({
      name: "Blurry side dish",
      estimatedQuantity: 1,
      estimatedServingUnit: "cup",
      estimatedMacros: validMacros,
      confidence: "low",
    });
    expect(result.success).toBe(false);
  });

  test("rejects negative calories in macros", () => {
    const result = aiDetectedFoodDraftSchema.safeParse({
      name: "Invalid item",
      estimatedQuantity: 1,
      estimatedServingUnit: "serving",
      estimatedMacros: { ...validMacros, calories: -10 },
      confidence: "high",
    });
    expect(result.success).toBe(false);
  });

  test("validates create scan request byte size", () => {
    const ok = createAiScanRequestSchema.safeParse({
      contentType: "image/jpeg",
      byteSize: 1024,
    });
    expect(ok.success).toBe(true);

    const tooLarge = createAiScanRequestSchema.safeParse({
      contentType: "image/jpeg",
      byteSize: 20 * 1024 * 1024,
    });
    expect(tooLarge.success).toBe(false);
  });
});
