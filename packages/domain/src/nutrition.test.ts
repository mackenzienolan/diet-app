import { describe, expect, test } from "bun:test";
import {
  macroNutrientsSchema,
  microNutrientsSchema,
  nutritionPerServingSchema,
  nutritionSnapshotSchema,
  servingUnitSchema,
} from "./nutrition";
import { foodServingUnitId } from "./ids";

const servingUnit = {
  id: foodServingUnitId("550e8400-e29b-41d4-a716-446655440001"),
  name: "cup",
  gramsMultiplier: 240,
};

describe("nutrition schemas", () => {
  test("accepts valid macros", () => {
    const parsed = macroNutrientsSchema.parse({
      calories: 100,
      proteinGrams: 5,
      carbohydrateGrams: 12,
      fatGrams: 3,
    });
    expect(parsed.calories).toBe(100);
  });

  test("rejects negative calories", () => {
    expect(() =>
      macroNutrientsSchema.parse({
        calories: -1,
        proteinGrams: 0,
        carbohydrateGrams: 0,
        fatGrams: 0,
      }),
    ).toThrow();
  });

  test("accepts missing optional micronutrients", () => {
    const parsed = microNutrientsSchema.parse({});
    expect(parsed.fiberGrams).toBeUndefined();
  });

  test("rejects negative micronutrient values", () => {
    expect(() => microNutrientsSchema.parse({ sodiumMilligrams: -5 })).toThrow();
  });

  test("parses nutrition snapshot", () => {
    const parsed = nutritionSnapshotSchema.parse({
      servingQuantity: 1,
      servingUnit,
      macros: {
        calories: 200,
        proteinGrams: 10,
        carbohydrateGrams: 20,
        fatGrams: 8,
      },
      capturedAt: "2026-06-30T12:00:00.000Z",
      foodName: "Oatmeal",
    });
    expect(parsed.foodName).toBe("Oatmeal");
  });

  test("parses full nutrition per serving", () => {
    const parsed = nutritionPerServingSchema.parse({
      servingQuantity: 2,
      servingUnit,
      macros: {
        calories: 300,
        proteinGrams: 15,
        carbohydrateGrams: 30,
        fatGrams: 10,
      },
    });
    expect(parsed.servingQuantity).toBe(2);
  });

  test("serving unit requires name", () => {
    expect(() =>
      servingUnitSchema.parse({
        id: servingUnit.id,
        name: "",
      }),
    ).toThrow();
  });
});
