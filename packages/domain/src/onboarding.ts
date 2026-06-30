import { z } from "zod";
import {
  activityLevelSchema,
  calorieDisplayModeSchema,
  goalPaceSchema,
  goalTypeSchema,
  sexSchema,
} from "./entities";
import { validateGoalSafety } from "./safety";

export type { CalorieDisplayMode } from "./entities";

export const onboardingGoalInputSchema = z.object({
  goalType: goalTypeSchema,
  activityLevel: activityLevelSchema,
  pace: goalPaceSchema.optional(),
  weightKg: z.number().positive(),
  heightCm: z.number().positive(),
  ageYears: z.number().int().min(13).max(120),
  sex: sexSchema,
  awarenessMode: z.boolean().default(false),
  gentleMode: z.boolean().default(false),
  calorieDisplayMode: calorieDisplayModeSchema.default("normal"),
  targetCalories: z.number().positive().optional(),
  proteinTargetGrams: z.number().nonnegative().optional(),
  carbohydrateTargetGrams: z.number().nonnegative().optional(),
  fatTargetGrams: z.number().nonnegative().optional(),
  safetyWarningsAcknowledged: z.boolean().default(false),
});
export type OnboardingGoalInput = z.infer<typeof onboardingGoalInputSchema>;

export type OnboardingValidationResult = {
  ok: boolean;
  safety: ReturnType<typeof validateGoalSafety>;
  parsed?: OnboardingGoalInput;
  fieldErrors?: Array<{ path: string; message: string }>;
};

export function validateOnboardingGoalInput(input: unknown): OnboardingValidationResult {
  const parsed = onboardingGoalInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      safety: {
        ok: false,
        estimatedBmr: null,
        recommendedCalories: null,
        warnings: [],
        errors: parsed.error.issues.map((issue) => ({
          code: "invalid_input",
          message: issue.message,
          severity: "error" as const,
        })),
      },
      fieldErrors: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    };
  }

  const data = parsed.data;
  const isAwareness = data.goalType === "awareness" || data.awarenessMode;

  const safety = validateGoalSafety({
    bmrInput: isAwareness
      ? undefined
      : {
          weightKg: data.weightKg,
          heightCm: data.heightCm,
          ageYears: data.ageYears,
          sex: data.sex,
        },
    goalType: data.goalType,
    targetCalories: data.targetCalories,
    proteinTargetGrams: data.proteinTargetGrams,
    carbohydrateTargetGrams: data.carbohydrateTargetGrams,
    fatTargetGrams: data.fatTargetGrams,
    pace: data.pace,
    activityLevel: data.activityLevel,
    awarenessMode: isAwareness,
    gentleMode: data.gentleMode,
  });

  if (!safety.ok) {
    return { ok: false, safety, parsed: data };
  }

  const hasWarnings = safety.warnings.some((warning) => warning.severity === "warning");
  if (hasWarnings && !data.safetyWarningsAcknowledged) {
    return {
      ok: false,
      safety: {
        ...safety,
        ok: false,
        errors: [
          ...safety.errors,
          {
            code: "safety_acknowledgement_required",
            message: "Acknowledge safety warnings before saving this goal.",
            severity: "error",
          },
        ],
      },
      parsed: data,
    };
  }

  return { ok: true, safety, parsed: data };
}
