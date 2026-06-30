import { z } from "zod";

/** UUID-compatible string IDs — branded for type safety across packages. */
export const uuidSchema = z.string().uuid();

export const userIdSchema = uuidSchema.brand<"UserId">();
export type UserId = z.infer<typeof userIdSchema>;

export const deviceIdSchema = uuidSchema.brand<"DeviceId">();
export type DeviceId = z.infer<typeof deviceIdSchema>;

export const foodItemIdSchema = uuidSchema.brand<"FoodItemId">();
export type FoodItemId = z.infer<typeof foodItemIdSchema>;

export const foodLogEntryIdSchema = uuidSchema.brand<"FoodLogEntryId">();
export type FoodLogEntryId = z.infer<typeof foodLogEntryIdSchema>;

export const foodServingUnitIdSchema = uuidSchema.brand<"FoodServingUnitId">();
export type FoodServingUnitId = z.infer<typeof foodServingUnitIdSchema>;

export const goalProfileIdSchema = uuidSchema.brand<"GoalProfileId">();
export type GoalProfileId = z.infer<typeof goalProfileIdSchema>;

export const aiScanIdSchema = uuidSchema.brand<"AiScanId">();
export type AiScanId = z.infer<typeof aiScanIdSchema>;

export const weightCheckInIdSchema = uuidSchema.brand<"WeightCheckInId">();
export type WeightCheckInId = z.infer<typeof weightCheckInIdSchema>;

export const subscriptionEntitlementIdSchema = uuidSchema.brand<"SubscriptionEntitlementId">();
export type SubscriptionEntitlementId = z.infer<typeof subscriptionEntitlementIdSchema>;

export function userId(value: string): UserId {
  return userIdSchema.parse(value);
}

export function deviceId(value: string): DeviceId {
  return deviceIdSchema.parse(value);
}

export function foodItemId(value: string): FoodItemId {
  return foodItemIdSchema.parse(value);
}

export function foodLogEntryId(value: string): FoodLogEntryId {
  return foodLogEntryIdSchema.parse(value);
}

export function foodServingUnitId(value: string): FoodServingUnitId {
  return foodServingUnitIdSchema.parse(value);
}

export function goalProfileId(value: string): GoalProfileId {
  return goalProfileIdSchema.parse(value);
}

export function aiScanId(value: string): AiScanId {
  return aiScanIdSchema.parse(value);
}

export function weightCheckInId(value: string): WeightCheckInId {
  return weightCheckInIdSchema.parse(value);
}

export function subscriptionEntitlementId(value: string): SubscriptionEntitlementId {
  return subscriptionEntitlementIdSchema.parse(value);
}
