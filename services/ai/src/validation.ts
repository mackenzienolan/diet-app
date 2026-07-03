import { z } from "zod";
import {
  aiDetectedFoodDraftSchema,
  aiScanConfidenceSchema,
  aiScanResultSchema,
  type AiScanCostMetadata,
  type AiScanResult,
} from "@diet-app/domain";

export type MealPhotoAnalysisInput = {
  imageUrl: string;
  userId: string;
  scanId?: string;
};

export type MealPhotoProviderOutput = {
  result: AiScanResult;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    imageUnits?: number;
  };
};

export type MealPhotoProvider = {
  providerName: string;
  modelName: string;
  analyzeMealPhoto: (input: MealPhotoAnalysisInput) => Promise<MealPhotoProviderOutput>;
  estimateCost: (
    input: MealPhotoAnalysisInput,
    output: MealPhotoProviderOutput,
  ) => AiScanCostMetadata;
};

export type SanityCheckResult =
  | { ok: true; result: AiScanResult; warnings: string[] }
  | { ok: false; userMessage: string; details: string[] };

const MACRO_CALORIE_TOLERANCE = 0.35;

export function buildProviderResultSchema() {
  return z.object({
    items: z
      .array(
        z.object({
          name: z.string().min(1),
          estimatedQuantity: z.number().positive(),
          estimatedServingUnit: z.string().min(1),
          estimatedMacros: z.object({
            calories: z.number().nonnegative(),
            proteinGrams: z.number().nonnegative(),
            carbohydrateGrams: z.number().nonnegative(),
            fatGrams: z.number().nonnegative(),
          }),
          calorieRange: z
            .object({ min: z.number().nonnegative(), max: z.number().nonnegative() })
            .optional(),
          portionRange: z
            .object({ min: z.number().positive(), max: z.number().positive() })
            .optional(),
          confidence: aiScanConfidenceSchema,
          uncertaintyNote: z.string().optional(),
          matchedFoodItemId: z.string().uuid().optional(),
        }),
      )
      .min(1),
    summary: z.string().optional(),
    warnings: z.array(z.string()).optional(),
  });
}

export function parseProviderJson(raw: unknown): AiScanResult {
  const schema = buildProviderResultSchema();
  const parsed = schema.parse(raw);
  return aiScanResultSchema.parse({
    items: parsed.items,
    summary: parsed.summary,
    warnings: parsed.warnings ?? [],
  });
}

export function validateScanSanity(raw: unknown): SanityCheckResult {
  const schema = buildProviderResultSchema();
  const prelim = schema.safeParse(raw);
  if (!prelim.success) {
    const missingConfidence = prelim.error.issues.some((issue) =>
      issue.path.includes("confidence"),
    );
    return {
      ok: false,
      userMessage: missingConfidence
        ? "We could not estimate this meal confidently. Try a clearer photo."
        : "We could not read a valid meal estimate from the photo.",
      details: prelim.error.issues.map((issue) => issue.message),
    };
  }

  const warnings: string[] = [...(prelim.data.warnings ?? [])];

  for (const item of prelim.data.items) {
    if (item.estimatedMacros.calories < 0) {
      return {
        ok: false,
        userMessage: "We found invalid nutrition values. Please edit before saving.",
        details: [`Negative calories for ${item.name}`],
      };
    }

    const macroCalories =
      item.estimatedMacros.proteinGrams * 4 +
      item.estimatedMacros.carbohydrateGrams * 4 +
      item.estimatedMacros.fatGrams * 9;
    if (item.estimatedMacros.calories > 0) {
      const delta = Math.abs(macroCalories - item.estimatedMacros.calories);
      if (delta / item.estimatedMacros.calories > MACRO_CALORIE_TOLERANCE) {
        warnings.push(
          `Macro calories for ${item.name} differ from total calories; review the estimate.`,
        );
      }
    }

    if (item.confidence === "low" && !item.uncertaintyNote?.trim()) {
      return {
        ok: false,
        userMessage: "Low-confidence items need a note so you can review them.",
        details: [`Missing uncertainty note for ${item.name}`],
      };
    }
  }

  try {
    const result = aiScanResultSchema.parse({
      items: prelim.data.items,
      summary: prelim.data.summary,
      warnings,
    });
    return { ok: true, result, warnings };
  } catch (error) {
    return {
      ok: false,
      userMessage: "We could not validate the meal estimate.",
      details: [error instanceof Error ? error.message : "Unknown validation error"],
    };
  }
}

export function mergeDraftWithMatches(
  result: AiScanResult,
  matches: Map<string, string | undefined>,
): AiScanResult {
  return {
    ...result,
    items: result.items.map((item) => {
      const matchedFoodItemId = matches.get(item.name.toLowerCase());
      if (!matchedFoodItemId) return item;
      return { ...item, matchedFoodItemId: matchedFoodItemId as typeof item.matchedFoodItemId };
    }),
  };
}

export function draftItemsToDomain(items: AiScanResult["items"]) {
  return items.map((item) => aiDetectedFoodDraftSchema.parse(item));
}
