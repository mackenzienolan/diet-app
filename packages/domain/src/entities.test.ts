import { describe, expect, test } from "bun:test";
import {
  aiScanSchema,
  entitlementSchema,
  foodItemSchema,
  foodLogEntrySchema,
  goalProfileSchema,
  userProfileSchema,
  weightCheckInSchema,
} from "./entities";
import {
  aiScanId,
  foodItemId,
  foodLogEntryId,
  foodServingUnitId,
  goalProfileId,
  subscriptionEntitlementId,
  userId,
  weightCheckInId,
} from "./ids";

const now = "2026-06-30T12:00:00.000Z";
const user = userId("550e8400-e29b-41d4-a716-446655440000");
const servingUnit = {
  id: foodServingUnitId("550e8400-e29b-41d4-a716-446655440001"),
  name: "serving",
  gramsMultiplier: 100,
};

const nutritionSnapshot = {
  servingQuantity: 1,
  servingUnit,
  macros: {
    calories: 200,
    proteinGrams: 10,
    carbohydrateGrams: 25,
    fatGrams: 6,
  },
  capturedAt: now,
  foodName: "Greek yogurt",
};

const trustMetadata = {
  sourceType: "user_private" as const,
  importedAt: now,
  confidence: "medium" as const,
  verificationLevel: "user_private" as const,
};

describe("core domain schemas", () => {
  test("parses UserProfile", () => {
    const parsed = userProfileSchema.parse({
      id: user,
      displayName: "Alex",
      locale: "en-US",
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.displayName).toBe("Alex");
  });

  test("parses GoalProfile", () => {
    const parsed = goalProfileSchema.parse({
      id: goalProfileId("550e8400-e29b-41d4-a716-446655440020"),
      userId: user,
      goalType: "weight_loss",
      targetCalories: 1800,
      activityLevel: "moderate",
      pace: "moderate",
      safetyWarningsAcknowledged: true,
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.goalType).toBe("weight_loss");
  });

  test("parses FoodItem", () => {
    const parsed = foodItemSchema.parse({
      id: foodItemId("550e8400-e29b-41d4-a716-446655440030"),
      userId: user,
      name: "Homemade chili",
      servingUnits: [servingUnit],
      defaultNutrition: {
        servingQuantity: 1,
        servingUnit,
        macros: nutritionSnapshot.macros,
      },
      trustMetadata,
      searchable: false,
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.name).toBe("Homemade chili");
  });

  test("parses FoodLogEntry", () => {
    const parsed = foodLogEntrySchema.parse({
      id: foodLogEntryId("550e8400-e29b-41d4-a716-446655440040"),
      userId: user,
      localDate: "2026-06-30",
      loggedAt: now,
      mealGroup: "lunch",
      source: "user_private",
      quantity: 1.5,
      servingUnitId: servingUnit.id,
      nutritionSnapshot,
      trustMetadata,
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.mealGroup).toBe("lunch");
  });

  test("parses AiScan", () => {
    const parsed = aiScanSchema.parse({
      id: aiScanId("550e8400-e29b-41d4-a716-446655440050"),
      userId: user,
      status: "completed",
      detectedDraftItems: [
        {
          name: "Salad",
          estimatedQuantity: 1,
          estimatedServingUnit: "bowl",
          estimatedMacros: nutritionSnapshot.macros,
          confidence: "medium",
        },
      ],
      finalLogEntryIds: [foodLogEntryId("550e8400-e29b-41d4-a716-446655440040")],
      provider: "openrouter",
      model: "google/gemini-2.0-flash-001",
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.status).toBe("completed");
  });

  test("parses WeightCheckIn", () => {
    const parsed = weightCheckInSchema.parse({
      id: weightCheckInId("550e8400-e29b-41d4-a716-446655440060"),
      userId: user,
      localDate: "2026-06-30",
      weight: 72.5,
      unit: "kg",
      source: "manual",
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.weight).toBe(72.5);
  });

  test("parses Entitlement", () => {
    const parsed = entitlementSchema.parse({
      id: subscriptionEntitlementId("550e8400-e29b-41d4-a716-446655440070"),
      userId: user,
      tier: "free",
      isPremium: false,
      isBeta: false,
      aiScanLimit: 5,
      aiScansUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
    expect(parsed.tier).toBe("free");
  });
});
