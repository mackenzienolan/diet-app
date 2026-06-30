import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const localFoodLogEntries = sqliteTable(
  "local_food_log_entries",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    foodItemId: text("food_item_id"),
    localDate: text("local_date").notNull(),
    loggedAt: text("logged_at").notNull(),
    mealGroup: text("meal_group").notNull(),
    source: text("source").notNull(),
    quantity: integer("quantity").notNull(),
    servingUnitId: text("serving_unit_id").notNull(),
    nutritionSnapshotJson: text("nutrition_snapshot_json").notNull(),
    trustMetadataJson: text("trust_metadata_json").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    deletedAt: text("deleted_at"),
  },
  (table) => [index("local_food_log_entries_date_idx").on(table.userId, table.localDate)],
);

export const localFoodItems = sqliteTable("local_food_items", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  name: text("name").notNull(),
  payloadJson: text("payload_json").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  deletedAt: text("deleted_at"),
});

export const localWeightCheckIns = sqliteTable("local_weight_check_ins", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  localDate: text("local_date").notNull(),
  payloadJson: text("payload_json").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  deletedAt: text("deleted_at"),
});

export const pendingMutations = sqliteTable("pending_mutations", {
  id: text("id").primaryKey(),
  entityName: text("entity_name").notNull(),
  recordId: text("record_id").notNull(),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
  deletedAt: text("deleted_at"),
  clientRevision: integer("client_revision"),
  status: text("status").notNull().default("pending"),
  lastError: text("last_error"),
  createdAt: text("created_at").notNull(),
});

export const syncState = sqliteTable("sync_state", {
  entity: text("entity").primaryKey(),
  cursor: text("cursor"),
  updatedAt: text("updated_at").notNull(),
});

export const deletedRecords = sqliteTable("deleted_records", {
  id: text("id").primaryKey(),
  entityName: text("entity_name").notNull(),
  recordId: text("record_id").notNull(),
  deletedAt: text("deleted_at").notNull(),
});

export const localStoreMeta = sqliteTable("local_store_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const LOCAL_STORE_MIGRATION = sql`
  CREATE TABLE IF NOT EXISTS local_food_log_entries (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    food_item_id TEXT,
    local_date TEXT NOT NULL,
    logged_at TEXT NOT NULL,
    meal_group TEXT NOT NULL,
    source TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    serving_unit_id TEXT NOT NULL,
    nutrition_snapshot_json TEXT NOT NULL,
    trust_metadata_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  CREATE INDEX IF NOT EXISTS local_food_log_entries_date_idx ON local_food_log_entries (user_id, local_date);
  CREATE TABLE IF NOT EXISTS local_food_items (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT,
    name TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  CREATE TABLE IF NOT EXISTS local_weight_check_ins (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    local_date TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  CREATE TABLE IF NOT EXISTS pending_mutations (
    id TEXT PRIMARY KEY NOT NULL,
    entity_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    client_revision INTEGER,
    status TEXT NOT NULL DEFAULT 'pending',
    last_error TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sync_state (
    entity TEXT PRIMARY KEY NOT NULL,
    cursor TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS deleted_records (
    id TEXT PRIMARY KEY NOT NULL,
    entity_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    deleted_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS local_store_meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
`;
