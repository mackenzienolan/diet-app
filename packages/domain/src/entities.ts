import { z } from "zod";
import {
  aiScanIdSchema,
  foodItemIdSchema,
  foodLogEntryIdSchema,
  goalProfileIdSchema,
  subscriptionEntitlementIdSchema,
  userIdSchema,
  weightCheckInIdSchema,
} from "./ids";
import {
  foodSourceTypeSchema,
  foodTrustMetadataSchema,
  validateFoodTrustMetadata,
} from "./food-trust";
import { nutritionPerServingSchema, nutritionSnapshotSchema, servingUnitSchema } from "./nutrition";

export const mealGroupSchema = z.enum(["breakfast", "lunch", "dinner", "snack", "custom"]);
export type MealGroup = z.infer<typeof mealGroupSchema>;

export const sexSchema = z.enum(["male", "female", "other", "prefer_not_to_say"]);
export type Sex = z.infer<typeof sexSchema>;

export const userProfileSchema = z.object({
  id: userIdSchema,
  displayName: z.string().min(1),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
  birthDate: z.string().date().optional(),
  sex: sexSchema.optional(),
  heightCm: z.number().positive().optional(),
  locale: z.string().default("en-US"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

export const goalTypeSchema = z.enum(["weight_loss", "maintenance", "weight_gain", "awareness"]);
export type GoalType = z.infer<typeof goalTypeSchema>;

export const activityLevelSchema = z.enum([
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
]);
export type ActivityLevel = z.infer<typeof activityLevelSchema>;

export const goalPaceSchema = z.enum(["slow", "moderate", "aggressive"]);
export type GoalPace = z.infer<typeof goalPaceSchema>;

export const calorieDisplayModeSchema = z.enum(["normal", "weekly", "hidden"]);
export type CalorieDisplayMode = z.infer<typeof calorieDisplayModeSchema>;

export const goalProfileSchema = z.object({
  id: goalProfileIdSchema,
  userId: userIdSchema,
  goalType: goalTypeSchema,
  targetCalories: z.number().positive().optional(),
  proteinTargetGrams: z.number().nonnegative().optional(),
  carbohydrateTargetGrams: z.number().nonnegative().optional(),
  fatTargetGrams: z.number().nonnegative().optional(),
  activityLevel: activityLevelSchema,
  pace: goalPaceSchema.optional(),
  awarenessMode: z.boolean().default(false),
  gentleMode: z.boolean().default(false),
  calorieDisplayMode: calorieDisplayModeSchema.default("normal"),
  weightKg: z.number().positive().optional(),
  safetyWarningsAcknowledged: z.boolean().default(false),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type GoalProfile = z.infer<typeof goalProfileSchema>;

const foodItemBaseSchema = z.object({
  id: foodItemIdSchema,
  userId: userIdSchema.optional(),
  name: z.string().min(1),
  brand: z.string().optional(),
  barcode: z.string().optional(),
  servingUnits: z.array(servingUnitSchema).min(1),
  defaultNutrition: nutritionPerServingSchema,
  trustMetadata: foodTrustMetadataSchema,
  searchable: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const foodItemSchema = foodItemBaseSchema.superRefine((item, ctx) => {
  if (!validateFoodTrustMetadata(item.trustMetadata)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Public or AI food items require source external ID and matching verification level",
      path: ["trustMetadata"],
    });
  }

  const { sourceType } = item.trustMetadata;
  if (sourceType === "user_private" || sourceType === "manual_quick_add") {
    if (item.searchable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Private and manual quick-add foods must not be publicly searchable",
        path: ["searchable"],
      });
    }
  } else if (!item.searchable) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Public database foods must be searchable",
      path: ["searchable"],
    });
  }
});
export type FoodItem = z.infer<typeof foodItemSchema>;

export const foodLogEntrySchema = z.object({
  id: foodLogEntryIdSchema,
  userId: userIdSchema,
  foodItemId: foodItemIdSchema.optional(),
  localDate: z.string().date(),
  loggedAt: z.string().datetime(),
  mealGroup: mealGroupSchema,
  source: foodSourceTypeSchema,
  quantity: z.number().positive(),
  servingUnitId: z.string().uuid(),
  nutritionSnapshot: nutritionSnapshotSchema,
  trustMetadata: foodTrustMetadataSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
});
export type FoodLogEntry = z.infer<typeof foodLogEntrySchema>;

export const aiScanStatusSchema = z.enum([
  "pending",
  "processing",
  "completed",
  "failed",
  "cancelled",
]);
export type AiScanStatus = z.infer<typeof aiScanStatusSchema>;

export const aiScanDraftItemSchema = z.object({
  name: z.string().min(1),
  estimatedQuantity: z.number().positive().optional(),
  estimatedCalories: z.number().nonnegative().optional(),
  confidence: z.enum(["high", "medium", "low", "unknown"]),
});
export type AiScanDraftItem = z.infer<typeof aiScanDraftItemSchema>;

export const aiScanSchema = z.object({
  id: aiScanIdSchema,
  userId: userIdSchema,
  status: aiScanStatusSchema,
  imageUrl: z.string().url().optional(),
  detectedDraftItems: z.array(aiScanDraftItemSchema).default([]),
  finalLogEntryIds: z.array(foodLogEntryIdSchema).default([]),
  provider: z.string().optional(),
  model: z.string().optional(),
  estimatedCostUsd: z.number().nonnegative().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AiScan = z.infer<typeof aiScanSchema>;

export const weightUnitSchema = z.enum(["kg", "lb"]);
export type WeightUnit = z.infer<typeof weightUnitSchema>;

export const weightCheckInSourceSchema = z.enum(["manual", "health_kit", "google_fit"]);
export type WeightCheckInSource = z.infer<typeof weightCheckInSourceSchema>;

export const weightCheckInSchema = z.object({
  id: weightCheckInIdSchema,
  userId: userIdSchema,
  localDate: z.string().date(),
  weight: z.number().positive(),
  unit: weightUnitSchema,
  source: weightCheckInSourceSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
});
export type WeightCheckIn = z.infer<typeof weightCheckInSchema>;

export const entitlementTierSchema = z.enum(["free", "premium", "beta"]);
export type EntitlementTier = z.infer<typeof entitlementTierSchema>;

export const entitlementSchema = z.object({
  id: subscriptionEntitlementIdSchema,
  userId: userIdSchema,
  tier: entitlementTierSchema,
  isPremium: z.boolean(),
  isBeta: z.boolean(),
  aiScanLimit: z.number().int().nonnegative(),
  aiScansUsed: z.number().int().nonnegative().default(0),
  expiresAt: z.string().datetime().nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Entitlement = z.infer<typeof entitlementSchema>;
