import { z } from "zod";
import { foodItemIdSchema, aiScanIdSchema, foodLogEntryIdSchema, userIdSchema } from "./ids";
import { macroNutrientsSchema } from "./nutrition";

const aiScanMealGroupSchema = z.enum(["breakfast", "lunch", "dinner", "snack", "custom"]);

export const aiScanStatusSchema = z.enum([
  "pending",
  "processing",
  "completed",
  "failed",
  "cancelled",
  "confirmed",
  "rejected",
]);
export type AiScanStatus = z.infer<typeof aiScanStatusSchema>;

export const aiScanConfidenceSchema = z.enum(["high", "medium", "low"]);
export type AiScanConfidence = z.infer<typeof aiScanConfidenceSchema>;

export const numericRangeSchema = z
  .object({
    min: z.number().nonnegative(),
    max: z.number().nonnegative(),
  })
  .refine((range) => range.max >= range.min, {
    message: "Range max must be greater than or equal to min",
  });
export type NumericRange = z.infer<typeof numericRangeSchema>;

export const aiDetectedFoodDraftSchema = z
  .object({
    name: z.string().min(1),
    estimatedQuantity: z.number().positive(),
    estimatedServingUnit: z.string().min(1),
    estimatedMacros: macroNutrientsSchema,
    calorieRange: numericRangeSchema.optional(),
    portionRange: numericRangeSchema.optional(),
    confidence: aiScanConfidenceSchema,
    uncertaintyNote: z.string().optional(),
    matchedFoodItemId: foodItemIdSchema.optional(),
  })
  .superRefine((item, ctx) => {
    if (item.confidence === "low" && !item.uncertaintyNote?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Low-confidence estimates must include an uncertainty note",
        path: ["uncertaintyNote"],
      });
    }
  });
export type AiDetectedFoodDraft = z.infer<typeof aiDetectedFoodDraftSchema>;

export const aiScanCostMetadataSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  imageUnits: z.number().int().nonnegative().optional(),
  estimatedCostUsd: z.number().nonnegative(),
});
export type AiScanCostMetadata = z.infer<typeof aiScanCostMetadataSchema>;

export const aiScanResultSchema = z.object({
  items: z.array(aiDetectedFoodDraftSchema).min(1),
  summary: z.string().optional(),
  warnings: z.array(z.string()).default([]),
});
export type AiScanResult = z.infer<typeof aiScanResultSchema>;

export const createAiScanRequestSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  byteSize: z.number().int().positive().max(10 * 1024 * 1024),
  mealGroup: aiScanMealGroupSchema.optional(),
  localDate: z.string().date().optional(),
});
export type CreateAiScanRequest = z.infer<typeof createAiScanRequestSchema>;

export const confirmAiScanRequestSchema = z.object({
  items: z.array(aiDetectedFoodDraftSchema).min(1),
  mealGroup: aiScanMealGroupSchema,
  localDate: z.string().date(),
});
export type ConfirmAiScanRequest = z.infer<typeof confirmAiScanRequestSchema>;

export const rejectAiScanRequestSchema = z.object({
  reason: z.string().optional(),
});
export type RejectAiScanRequest = z.infer<typeof rejectAiScanRequestSchema>;

export const aiScanImageRefSchema = z.object({
  blobUrl: z.string().url(),
  blobPath: z.string().min(1),
  expiresAt: z.string().datetime(),
});
export type AiScanImageRef = z.infer<typeof aiScanImageRefSchema>;

export const aiScanRecordSchema = z.object({
  id: aiScanIdSchema,
  userId: userIdSchema,
  status: aiScanStatusSchema,
  imageRef: aiScanImageRefSchema.optional(),
  detectedDraftItems: z.array(aiDetectedFoodDraftSchema).default([]),
  finalLogEntryIds: z.array(foodLogEntryIdSchema).default([]),
  provider: z.string().optional(),
  model: z.string().optional(),
  costMetadata: aiScanCostMetadataSchema.optional(),
  errorMessage: z.string().optional(),
  mealGroup: aiScanMealGroupSchema.optional(),
  localDate: z.string().date().optional(),
  workflowRequestId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AiScanRecord = z.infer<typeof aiScanRecordSchema>;

export const createAiScanResponseSchema = z.object({
  scan: aiScanRecordSchema,
  uploadUrl: z.string().url().optional(),
  uploadToken: z.string().optional(),
});
export type CreateAiScanResponse = z.infer<typeof createAiScanResponseSchema>;
