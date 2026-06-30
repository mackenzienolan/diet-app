import { z } from "zod";
import { activityLevelSchema, goalPaceSchema, goalTypeSchema, sexSchema } from "./entities";

/** Conservative placeholders — require expert review before public launch. */
export const MINIMUM_CALORIE_FLOOR = 1200;
export const MAXIMUM_DAILY_DEFICIT = 750;
export const AGGRESSIVE_DEFICIT_THRESHOLD = 500;

export const bmrInputSchema = z.object({
  weightKg: z.number().positive(),
  heightCm: z.number().positive(),
  ageYears: z.number().int().min(13).max(120),
  sex: sexSchema,
});
export type BmrInput = z.infer<typeof bmrInputSchema>;

export const goalSafetyInputSchema = z.object({
  bmrInput: bmrInputSchema.optional(),
  estimatedBmr: z.number().positive().optional(),
  goalType: goalTypeSchema,
  targetCalories: z.number().positive().optional(),
  proteinTargetGrams: z.number().nonnegative().optional(),
  carbohydrateTargetGrams: z.number().nonnegative().optional(),
  fatTargetGrams: z.number().nonnegative().optional(),
  pace: goalPaceSchema.optional(),
  activityLevel: activityLevelSchema,
  awarenessMode: z.boolean().default(false),
  gentleMode: z.boolean().default(false),
});
export type GoalSafetyInput = z.infer<typeof goalSafetyInputSchema>;

export type GoalSafetyWarning = {
  code: string;
  message: string;
  severity: "info" | "warning" | "error";
};

export type GoalSafetyResult = {
  ok: boolean;
  estimatedBmr: number | null;
  recommendedCalories: number | null;
  warnings: GoalSafetyWarning[];
  errors: GoalSafetyWarning[];
};

const ACTIVITY_MULTIPLIERS: Record<z.infer<typeof activityLevelSchema>, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Mifflin-St Jeor estimate — placeholder for MVP safety checks. */
export function estimateBmr(input: BmrInput): number {
  const { weightKg, heightCm, ageYears, sex } = input;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  if (sex === "male") {
    return base + 5;
  }
  if (sex === "female") {
    return base - 161;
  }
  return base - 78;
}

export function estimateTdee(bmr: number, activityLevel: z.infer<typeof activityLevelSchema>): number {
  return bmr * ACTIVITY_MULTIPLIERS[activityLevel];
}

function deficitForPace(pace: z.infer<typeof goalPaceSchema> | undefined): number {
  switch (pace) {
    case "slow":
      return 250;
    case "moderate":
      return 400;
    case "aggressive":
      return AGGRESSIVE_DEFICIT_THRESHOLD;
    default:
      return 400;
  }
}

export function validateGoalSafety(input: GoalSafetyInput): GoalSafetyResult {
  const warnings: GoalSafetyWarning[] = [];
  const errors: GoalSafetyWarning[] = [];

  if (input.goalType === "awareness" || input.awarenessMode) {
    return {
      ok: true,
      estimatedBmr: null,
      recommendedCalories: null,
      warnings: [
        {
          code: "awareness_mode",
          message: "Awareness mode skips calorie targets and deficit checks.",
          severity: "info",
        },
      ],
      errors: [],
    };
  }

  let bmr: number | null = input.estimatedBmr ?? null;
  if (input.bmrInput) {
    bmr = estimateBmr(input.bmrInput);
  }

  if (bmr === null) {
    errors.push({
      code: "missing_bmr_input",
      message: "Weight, height, age, and sex are required for safe goal validation.",
      severity: "error",
    });
    return { ok: false, estimatedBmr: null, recommendedCalories: null, warnings, errors };
  }

  const tdee = estimateTdee(bmr, input.activityLevel);
  let recommendedCalories = tdee;

  if (input.goalType === "weight_loss") {
    const deficit = input.gentleMode
      ? Math.min(deficitForPace("slow"), 300)
      : deficitForPace(input.pace);
    recommendedCalories = tdee - deficit;

    if (deficit > MAXIMUM_DAILY_DEFICIT) {
      errors.push({
        code: "excessive_deficit",
        message: `Daily deficit exceeds safe maximum of ${MAXIMUM_DAILY_DEFICIT} kcal.`,
        severity: "error",
      });
    }

    if (recommendedCalories < MINIMUM_CALORIE_FLOOR) {
      errors.push({
        code: "below_minimum_floor",
        message: `Target calories fall below minimum floor of ${MINIMUM_CALORIE_FLOOR} kcal.`,
        severity: "error",
      });
    }
  } else if (input.goalType === "weight_gain") {
    recommendedCalories = tdee + deficitForPace(input.pace ?? "moderate");
  }

  if (input.targetCalories !== undefined) {
    if (input.targetCalories < MINIMUM_CALORIE_FLOOR && input.goalType === "weight_loss") {
      errors.push({
        code: "unsafe_target_calories",
        message: `Target of ${input.targetCalories} kcal is below the minimum safe floor.`,
        severity: "error",
      });
    }

    const deficit = tdee - input.targetCalories;
    if (input.goalType === "weight_loss" && deficit > MAXIMUM_DAILY_DEFICIT) {
      errors.push({
        code: "unsafe_aggressive_deficit",
        message: "Requested target implies an aggressive deficit that exceeds safe limits.",
        severity: "error",
      });
    }

    if (input.goalType === "weight_loss" && input.pace === "aggressive" && !input.gentleMode) {
      warnings.push({
        code: "aggressive_pace",
        message: "Aggressive pace selected — consider acknowledging safety warnings.",
        severity: "warning",
      });
    }
  }

  const macroWarnings = validateMacroSanity(input);
  warnings.push(...macroWarnings);

  return {
    ok: errors.length === 0,
    estimatedBmr: bmr,
    recommendedCalories,
    warnings,
    errors,
  };
}

export function validateMacroSanity(input: GoalSafetyInput): GoalSafetyWarning[] {
  const warnings: GoalSafetyWarning[] = [];
  const target = input.targetCalories;

  if (target === undefined) {
    return warnings;
  }

  const protein = input.proteinTargetGrams;
  const carbs = input.carbohydrateTargetGrams;
  const fat = input.fatTargetGrams;

  if (protein !== undefined && protein * 4 > target) {
    warnings.push({
      code: "macro_protein_exceeds_calories",
      message: "Protein target exceeds total calorie target.",
      severity: "warning",
    });
  }

  if (carbs !== undefined && fat !== undefined && protein !== undefined) {
    const macroCalories = protein * 4 + carbs * 4 + fat * 9;
    if (macroCalories > target * 1.1) {
      warnings.push({
        code: "macro_sum_exceeds_calories",
        message: "Macro targets sum to more than 110% of calorie target.",
        severity: "warning",
      });
    }
  }

  return warnings;
}

export function validateBmrInput(input: unknown): GoalSafetyResult {
  const parsed = bmrInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      estimatedBmr: null,
      recommendedCalories: null,
      warnings: [],
      errors: parsed.error.issues.map((issue) => ({
        code: "invalid_bmr_input",
        message: issue.message,
        severity: "error" as const,
      })),
    };
  }
  return {
    ok: true,
    estimatedBmr: estimateBmr(parsed.data),
    recommendedCalories: null,
    warnings: [],
    errors: [],
  };
}

export function validateGoalPace(
  pace: z.infer<typeof goalPaceSchema> | undefined,
  gentleMode: boolean,
): GoalSafetyWarning[] {
  if (gentleMode && pace === "aggressive") {
    return [
      {
        code: "gentle_mode_conflict",
        message: "Gentle mode cannot be combined with aggressive pace.",
        severity: "warning",
      },
    ];
  }
  return [];
}
