import { describe, expect, test } from "bun:test";
import {
  aiScanId,
  deviceId,
  foodItemId,
  foodLogEntryId,
  foodServingUnitId,
  goalProfileId,
  subscriptionEntitlementId,
  userId,
  weightCheckInId,
} from "./ids";

const SAMPLE_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("domain IDs", () => {
  test.each([
    ["UserId", userId],
    ["DeviceId", deviceId],
    ["FoodItemId", foodItemId],
    ["FoodLogEntryId", foodLogEntryId],
    ["FoodServingUnitId", foodServingUnitId],
    ["GoalProfileId", goalProfileId],
    ["AiScanId", aiScanId],
    ["WeightCheckInId", weightCheckInId],
    ["SubscriptionEntitlementId", subscriptionEntitlementId],
  ] as const)("accepts valid UUID for %s", (_label, factory) => {
    expect(String(factory(SAMPLE_UUID))).toBe(SAMPLE_UUID);
  });

  test("rejects invalid UUID", () => {
    expect(() => userId("not-a-uuid")).toThrow();
  });
});
