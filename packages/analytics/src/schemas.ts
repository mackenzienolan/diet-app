import { z } from "zod";
import { AnalyticsEvents, type AnalyticsEventName } from "./types";

const mealGroupSchema = z.enum(["breakfast", "lunch", "dinner", "snack", "custom"]);

const baseSafeSchema = z
  .object({
    sourceType: z.string().optional(),
    mealGroup: mealGroupSchema.optional(),
    confidenceLabel: z.string().optional(),
    elapsedTimeBucket: z.string().optional(),
    offline: z.boolean().optional(),
    reason: z.string().max(120).optional(),
    gentleMode: z.boolean().optional(),
    featureFlagCohort: z.string().optional(),
    edited: z.boolean().optional(),
    itemCount: z.number().int().nonnegative().optional(),
    loggedDaysCount: z.number().int().nonnegative().optional(),
    hasWeightTrend: z.boolean().optional(),
    calorieDisplayMode: z.enum(["normal", "weekly", "hidden"]).optional(),
    rating: z.number().int().min(1).max(5).optional(),
  })
  .strict();

export const analyticsEventPayloadSchemas = {
  [AnalyticsEvents.FIRST_FOOD_LOGGED]: baseSafeSchema,
  [AnalyticsEvents.FOOD_LOG_SAVED]: baseSafeSchema,
  [AnalyticsEvents.AI_SCAN_STARTED]: baseSafeSchema,
  [AnalyticsEvents.AI_SCAN_COMPLETED]: baseSafeSchema,
  [AnalyticsEvents.AI_SCAN_EDITED_BEFORE_SAVE]: baseSafeSchema,
  [AnalyticsEvents.AI_SCAN_REJECTED]: baseSafeSchema,
  [AnalyticsEvents.BARCODE_LOOKUP_SUCCEEDED]: baseSafeSchema,
  [AnalyticsEvents.BARCODE_LOOKUP_NOT_FOUND]: baseSafeSchema,
  [AnalyticsEvents.WEEKLY_PROGRESS_VIEWED]: baseSafeSchema,
  [AnalyticsEvents.TRUST_SURVEY_ANSWERED]: baseSafeSchema.extend({
    rating: z.number().int().min(1).max(5),
  }),
} as const;

export type AnalyticsEventPayloadMap = {
  [K in keyof typeof analyticsEventPayloadSchemas]: z.infer<(typeof analyticsEventPayloadSchemas)[K]>;
};

export function parseAnalyticsEventPayload(
  name: AnalyticsEventName,
  properties: Record<string, unknown>,
) {
  const schema = analyticsEventPayloadSchemas[name as keyof typeof analyticsEventPayloadSchemas];
  if (!schema) {
    return baseSafeSchema.partial().parse(properties);
  }
  return schema.parse(properties);
}
