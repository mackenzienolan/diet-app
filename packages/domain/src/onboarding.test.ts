import { describe, expect, test } from "bun:test";
import { validateOnboardingGoalInput } from "./onboarding";

describe("onboarding goal validation", () => {
  test("rejects unsafe weight loss targets", () => {
    const result = validateOnboardingGoalInput({
      goalType: "weight_loss",
      activityLevel: "sedentary",
      pace: "aggressive",
      weightKg: 80,
      heightCm: 175,
      ageYears: 35,
      sex: "female",
      targetCalories: 900,
      safetyWarningsAcknowledged: true,
    });
    expect(result.ok).toBe(false);
    expect(result.safety.errors.some((error) => error.code === "unsafe_target_calories")).toBe(true);
  });

  test("accepts awareness mode", () => {
    const result = validateOnboardingGoalInput({
      goalType: "awareness",
      activityLevel: "moderate",
      weightKg: 70,
      heightCm: 170,
      ageYears: 30,
      sex: "male",
      awarenessMode: true,
      calorieDisplayMode: "hidden",
      safetyWarningsAcknowledged: false,
    });
    expect(result.ok).toBe(true);
  });

  test("requires safety acknowledgement when warnings exist", () => {
    const result = validateOnboardingGoalInput({
      goalType: "weight_loss",
      activityLevel: "moderate",
      pace: "aggressive",
      weightKg: 80,
      heightCm: 175,
      ageYears: 35,
      sex: "female",
      targetCalories: 1700,
      safetyWarningsAcknowledged: false,
    });
    expect(result.ok).toBe(false);
    expect(result.safety.errors.some((error) => error.code === "safety_acknowledgement_required")).toBe(
      true,
    );
  });
});
