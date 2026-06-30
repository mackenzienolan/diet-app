import { describe, expect, test } from "bun:test";
import { MIGRATION_ADVISORY_LOCK_ID } from "./migration-lock";
import {
  aiScans,
  deletedRecords,
  devices,
  foodImportBatches,
  foodItems,
  foodLogEntries,
  foodServingUnits,
  goalProfiles,
  subscriptionEntitlements,
  syncCursors,
  users,
  weightCheckIns,
} from "./schema";

describe("@diet-app/db", () => {
  test("defines users table", () => {
    expect(users.email.name).toBe("email");
  });

  test("defines all MVP tables", () => {
    expect(devices.userId.name).toBe("user_id");
    expect(goalProfiles.goalType.name).toBe("goal_type");
    expect(foodItems.name.name).toBe("name");
    expect(foodItems.searchNameNormalized.name).toBe("search_name_normalized");
    expect(foodImportBatches.sourceType.name).toBe("source_type");
    expect(foodServingUnits.foodItemId.name).toBe("food_item_id");
    expect(foodLogEntries.nutritionSnapshot.name).toBe("nutrition_snapshot");
    expect(aiScans.status.name).toBe("status");
    expect(weightCheckIns.weight.name).toBe("weight");
    expect(syncCursors.cursor.name).toBe("cursor");
    expect(deletedRecords.recordId.name).toBe("record_id");
    expect(subscriptionEntitlements.tier.name).toBe("tier");
  });

  test("uses stable advisory lock id", () => {
    expect(MIGRATION_ADVISORY_LOCK_ID).toBeGreaterThan(0);
  });
});
