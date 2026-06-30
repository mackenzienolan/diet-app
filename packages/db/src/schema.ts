import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Nutrition snapshots are stored as JSONB on food_log_entries (and embedded on food_items)
 * rather than normalized columns because:
 * - Log entries must remain immutable even when source food_items rows change.
 * - Snapshot shape mirrors domain NutritionSnapshot (serving, macros, optional micros, capturedAt).
 * - Source micronutrient coverage varies; JSON avoids sparse nullable columns per nutrient.
 */
export type NutritionSnapshotJson = {
  servingQuantity: number;
  servingUnit: {
    id: string;
    name: string;
    gramsMultiplier?: number;
    householdMeasure?: string;
  };
  macros: {
    calories: number;
    proteinGrams: number;
    carbohydrateGrams: number;
    fatGrams: number;
  };
  micros?: Record<string, number>;
  capturedAt: string;
  foodName: string;
  brand?: string;
};

export type FoodTrustMetadataJson = {
  sourceType: string;
  sourceExternalId?: string;
  sourceUrl?: string;
  importedAt: string;
  confidence: string;
  verificationLevel: string;
};

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  authUserId: text("auth_user_id").unique(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  birthYear: integer("birth_year"),
  birthDate: text("birth_date"),
  sex: text("sex"),
  heightCm: numeric("height_cm", { precision: 6, scale: 2 }),
  locale: text("locale").notNull().default("en-US"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const devices = pgTable(
  "devices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    deviceName: text("device_name"),
    platform: text("platform").notNull(),
    pushToken: text("push_token"),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("devices_user_id_idx").on(table.userId)],
);

export const goalProfiles = pgTable(
  "goal_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    goalType: text("goal_type").notNull(),
    targetCalories: integer("target_calories"),
    proteinTargetGrams: numeric("protein_target_grams", { precision: 8, scale: 2 }),
    carbohydrateTargetGrams: numeric("carbohydrate_target_grams", { precision: 8, scale: 2 }),
    fatTargetGrams: numeric("fat_target_grams", { precision: 8, scale: 2 }),
    activityLevel: text("activity_level").notNull(),
    pace: text("pace"),
    awarenessMode: boolean("awareness_mode").notNull().default(false),
    gentleMode: boolean("gentle_mode").notNull().default(false),
    calorieDisplayMode: text("calorie_display_mode").notNull().default("normal"),
    weightKg: numeric("weight_kg", { precision: 8, scale: 3 }),
    safetyWarningsAcknowledged: boolean("safety_warnings_acknowledged").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("goal_profiles_user_id_idx").on(table.userId)],
);

export const foodItems = pgTable(
  "food_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id),
    name: text("name").notNull(),
    brand: text("brand"),
    barcode: text("barcode"),
    sourceType: text("source_type"),
    sourceExternalId: text("source_external_id"),
    searchNameNormalized: text("search_name_normalized"),
    defaultNutrition: jsonb("default_nutrition").$type<NutritionSnapshotJson>().notNull(),
    trustMetadata: jsonb("trust_metadata").$type<FoodTrustMetadataJson>().notNull(),
    searchable: boolean("searchable").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("food_items_user_id_idx").on(table.userId),
    index("food_items_name_idx").on(table.name),
    index("food_items_barcode_idx").on(table.barcode),
    index("food_items_search_name_normalized_idx").on(table.searchNameNormalized),
    uniqueIndex("food_items_barcode_public_unique_idx")
      .on(table.barcode)
      .where(sql`barcode IS NOT NULL AND user_id IS NULL`),
    uniqueIndex("food_items_barcode_user_unique_idx")
      .on(table.barcode, table.userId)
      .where(sql`barcode IS NOT NULL AND user_id IS NOT NULL`),
    uniqueIndex("food_items_source_external_unique_idx")
      .on(table.sourceType, table.sourceExternalId)
      .where(sql`source_external_id IS NOT NULL AND user_id IS NULL`),
  ],
);

export const foodImportBatches = pgTable(
  "food_import_batches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceType: text("source_type").notNull(),
    status: text("status").notNull().default("pending"),
    insertedCount: integer("inserted_count").notNull().default(0),
    updatedCount: integer("updated_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("food_import_batches_source_type_idx").on(table.sourceType)],
);

export const foodServingUnits = pgTable(
  "food_serving_units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    foodItemId: uuid("food_item_id")
      .notNull()
      .references(() => foodItems.id),
    name: text("name").notNull(),
    gramsMultiplier: numeric("grams_multiplier", { precision: 10, scale: 4 }),
    householdMeasure: text("household_measure"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("food_serving_units_food_item_id_idx").on(table.foodItemId)],
);

export const foodLogEntries = pgTable(
  "food_log_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    foodItemId: uuid("food_item_id").references(() => foodItems.id),
    localDate: text("local_date").notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull(),
    mealGroup: text("meal_group").notNull(),
    source: text("source").notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 4 }).notNull(),
    servingUnitId: uuid("serving_unit_id").notNull(),
    nutritionSnapshot: jsonb("nutrition_snapshot").$type<NutritionSnapshotJson>().notNull(),
    trustMetadata: jsonb("trust_metadata").$type<FoodTrustMetadataJson>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("food_log_entries_user_local_date_idx").on(table.userId, table.localDate),
    index("food_log_entries_user_logged_at_idx").on(table.userId, table.loggedAt),
  ],
);

export const aiScans = pgTable(
  "ai_scans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    status: text("status").notNull().default("pending"),
    imageUrl: text("image_url"),
    detectedDraftItems: jsonb("detected_draft_items")
      .$type<Array<{ name: string; estimatedQuantity?: number; estimatedCalories?: number; confidence: string }>>()
      .notNull()
      .default([]),
    finalLogEntryIds: jsonb("final_log_entry_ids").$type<string[]>().notNull().default([]),
    provider: text("provider"),
    model: text("model"),
    estimatedCostUsd: numeric("estimated_cost_usd", { precision: 10, scale: 6 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("ai_scans_user_id_idx").on(table.userId)],
);

export const weightCheckIns = pgTable(
  "weight_check_ins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    localDate: text("local_date").notNull(),
    weight: numeric("weight", { precision: 8, scale: 3 }).notNull(),
    unit: text("unit").notNull(),
    source: text("source").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("weight_check_ins_user_local_date_idx").on(table.userId, table.localDate),
  ],
);

export const syncCursors = pgTable(
  "sync_cursors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id),
    entityName: text("entity_name").notNull(),
    cursor: text("cursor").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sync_cursors_user_device_entity_unique_idx").on(
      table.userId,
      table.deviceId,
      table.entityName,
    ),
  ],
);

export const deletedRecords = pgTable(
  "deleted_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    entityName: text("entity_name").notNull(),
    recordId: uuid("record_id").notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("deleted_records_user_entity_idx").on(table.userId, table.entityName),
    uniqueIndex("deleted_records_entity_record_unique_idx").on(table.entityName, table.recordId),
  ],
);

export const subscriptionEntitlements = pgTable(
  "subscription_entitlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id)
      .unique(),
    tier: text("tier").notNull().default("free"),
    isPremium: boolean("is_premium").notNull().default(false),
    isBeta: boolean("is_beta").notNull().default(false),
    aiScanLimit: integer("ai_scan_limit").notNull().default(5),
    aiScansUsed: integer("ai_scans_used").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("subscription_entitlements_user_id_idx").on(table.userId)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Device = typeof devices.$inferSelect;
export type GoalProfile = typeof goalProfiles.$inferSelect;
export type FoodItem = typeof foodItems.$inferSelect;
export type FoodImportBatch = typeof foodImportBatches.$inferSelect;
export type NewFoodImportBatch = typeof foodImportBatches.$inferInsert;
export type FoodServingUnit = typeof foodServingUnits.$inferSelect;
export type FoodLogEntry = typeof foodLogEntries.$inferSelect;
export type AiScan = typeof aiScans.$inferSelect;
export type WeightCheckIn = typeof weightCheckIns.$inferSelect;
export type SyncCursor = typeof syncCursors.$inferSelect;
export type DeletedRecord = typeof deletedRecords.$inferSelect;
export type SubscriptionEntitlement = typeof subscriptionEntitlements.$inferSelect;
