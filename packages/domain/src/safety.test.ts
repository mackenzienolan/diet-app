import { describe, expect, test } from "bun:test";
import {
  MINIMUM_CALORIE_FLOOR,
  validateBmrInput,
  validateGoalPace,
  validateGoalSafety,
} from "./safety";

describe("goal safety rules", () => {
  const bmrInput = {
    weightKg: 80,
    heightCm: 175,
    ageYears: 35,
    sex: "female" as const,
  };

  test("returns safe target for moderate weight loss", () => {
    const result = validateGoalSafety({
      bmrInput,
      goalType: "weight_loss",
      pace: "moderate",
      activityLevel: "moderate",
      targetCalories: 1700,
      awarenessMode: false,
      gentleMode: false,
    });
    expect(result.ok).toBe(true);
    expect(result.estimatedBmr).toBeGreaterThan(0);
    expect(result.recommendedCalories).toBeGreaterThan(MINIMUM_CALORIE_FLOOR);
  });

  test("rejects unsafe aggressive deficit", () => {
    const result = validateGoalSafety({
      bmrInput,
      goalType: "weight_loss",
      pace: "aggressive",
      activityLevel: "sedentary",
      targetCalories: 900,
      awarenessMode: false,
      gentleMode: false,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.code === "unsafe_target_calories")).toBe(true);
  });

  test("allows awareness mode without health inputs", () => {
    const result = validateGoalSafety({
      goalType: "awareness",
      activityLevel: "sedentary",
      awarenessMode: true,
      gentleMode: false,
    });
    expect(result.ok).toBe(true);
    expect(result.warnings.some((w) => w.code === "awareness_mode")).toBe(true);
  });

  test("reports missing required health inputs", () => {
    const result = validateGoalSafety({
      goalType: "weight_loss",
      activityLevel: "moderate",
      targetCalories: 1500,
      awarenessMode: false,
      gentleMode: false,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.code === "missing_bmr_input")).toBe(true);
  });

  test("validates BMR input schema", () => {
    const invalid = validateBmrInput({ weightKg: -1, heightCm: 170, ageYears: 30, sex: "male" });
    expect(invalid.ok).toBe(false);

    const valid = validateBmrInput({
      weightKg: 70,
      heightCm: 170,
      ageYears: 30,
      sex: "male",
    });
    expect(valid.ok).toBe(true);
    expect(valid.estimatedBmr).toBeGreaterThan(0);
  });

  test("warns when gentle mode conflicts with aggressive pace", () => {
    const warnings = validateGoalPace("aggressive", true);
    expect(warnings.some((w) => w.code === "gentle_mode_conflict")).toBe(true);
  });
});
