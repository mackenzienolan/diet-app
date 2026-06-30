import { describe, expect, test } from "bun:test";
import { foodItemSchema } from "./entities";
import { foodItemId, foodServingUnitId, userId } from "./ids";
import { validateFoodTrustMetadata } from "./food-trust";

const servingUnit = {
  id: foodServingUnitId("550e8400-e29b-41d4-a716-446655440002"),
  name: "serving",
  gramsMultiplier: 100,
};

const baseNutrition = {
  servingQuantity: 1,
  servingUnit,
  macros: {
    calories: 150,
    proteinGrams: 8,
    carbohydrateGrams: 18,
    fatGrams: 5,
  },
};

const now = "2026-06-30T12:00:00.000Z";

describe("food trust metadata", () => {
  test("requires external ID for USDA foods", () => {
    const metadata = {
      sourceType: "usda" as const,
      importedAt: now,
      confidence: "high" as const,
      verificationLevel: "public_database" as const,
    };
    expect(validateFoodTrustMetadata(metadata)).toBe(false);
  });

  test("accepts USDA food with external ID", () => {
    const result = foodItemSchema.safeParse({
      id: foodItemId("550e8400-e29b-41d4-a716-446655440010"),
      name: "Apple, raw",
      servingUnits: [servingUnit],
      defaultNutrition: baseNutrition,
      trustMetadata: {
        sourceType: "usda",
        sourceExternalId: "171688",
        importedAt: now,
        confidence: "high",
        verificationLevel: "public_database",
      },
      searchable: true,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.success).toBe(true);
  });

  test("rejects public food without source metadata", () => {
    const result = foodItemSchema.safeParse({
      id: foodItemId("550e8400-e29b-41d4-a716-446655440011"),
      name: "Mystery food",
      servingUnits: [servingUnit],
      defaultNutrition: baseNutrition,
      trustMetadata: {
        sourceType: "usda",
        importedAt: now,
        confidence: "unknown",
        verificationLevel: "public_database",
      },
      searchable: true,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.success).toBe(false);
  });

  test("allows user_private food without external ID", () => {
    const result = foodItemSchema.safeParse({
      id: foodItemId("550e8400-e29b-41d4-a716-446655440012"),
      userId: userId("550e8400-e29b-41d4-a716-446655440000"),
      name: "My smoothie",
      servingUnits: [servingUnit],
      defaultNutrition: baseNutrition,
      trustMetadata: {
        sourceType: "user_private",
        importedAt: now,
        confidence: "medium",
        verificationLevel: "user_private",
      },
      searchable: false,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.success).toBe(true);
  });

  test("allows manual_quick_add without external ID", () => {
    const result = foodItemSchema.safeParse({
      id: foodItemId("550e8400-e29b-41d4-a716-446655440013"),
      name: "Quick snack",
      servingUnits: [servingUnit],
      defaultNutrition: baseNutrition,
      trustMetadata: {
        sourceType: "manual_quick_add",
        importedAt: now,
        confidence: "low",
        verificationLevel: "estimated",
      },
      searchable: false,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.success).toBe(true);
  });
});
