import { z } from "zod";

export const foodSourceTypeSchema = z.enum([
  "usda",
  "open_food_facts",
  "user_private",
  "ai_estimate",
  "manual_quick_add",
]);
export type FoodSourceType = z.infer<typeof foodSourceTypeSchema>;

export const verificationLevelSchema = z.enum([
  "public_database",
  "barcode_public",
  "user_private",
  "estimated",
]);
export type VerificationLevel = z.infer<typeof verificationLevelSchema>;

export const confidenceLabelSchema = z.enum(["high", "medium", "low", "unknown"]);
export type ConfidenceLabel = z.infer<typeof confidenceLabelSchema>;

export const foodTrustMetadataSchema = z.object({
  sourceType: foodSourceTypeSchema,
  sourceExternalId: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  importedAt: z.string().datetime(),
  confidence: confidenceLabelSchema,
  verificationLevel: verificationLevelSchema,
});
export type FoodTrustMetadata = z.infer<typeof foodTrustMetadataSchema>;

const PUBLIC_SOURCE_TYPES = new Set<FoodSourceType>([
  "usda",
  "open_food_facts",
  "ai_estimate",
]);

export function requiresPublicSourceMetadata(sourceType: FoodSourceType): boolean {
  return PUBLIC_SOURCE_TYPES.has(sourceType);
}

export function validateFoodTrustMetadata(metadata: FoodTrustMetadata): boolean {
  if (requiresPublicSourceMetadata(metadata.sourceType)) {
    return Boolean(metadata.sourceExternalId);
  }
  if (metadata.sourceType === "user_private") {
    return metadata.verificationLevel === "user_private";
  }
  if (metadata.sourceType === "manual_quick_add") {
    return metadata.verificationLevel === "estimated";
  }
  return true;
}
