import { randomUUID } from "crypto";
import { and, desc, eq, gte, isNull, lte } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import type { ClientMutationEnvelope, SyncableEntityName } from "../index";
import {
  deletedRecords,
  localFoodLogEntries,
  localStoreMeta,
  localWeightCheckIns,
  pendingMutations,
  syncState,
} from "./schema";
import type {
  LocalFoodLogEntry,
  LocalStore,
  LocalWeightCheckIn,
  PendingMutationRecord,
} from "./types";

type LocalSchema = {
  localFoodLogEntries: typeof localFoodLogEntries;
  localWeightCheckIns: typeof localWeightCheckIns;
  pendingMutations: typeof pendingMutations;
  syncState: typeof syncState;
  deletedRecords: typeof deletedRecords;
  localStoreMeta: typeof localStoreMeta;
};

export type { LocalSchema };

export function runLocalStoreMigrations(db: BunSQLiteDatabase<LocalSchema>): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS local_food_log_entries (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      food_item_id TEXT,
      local_date TEXT NOT NULL,
      logged_at TEXT NOT NULL,
      meal_group TEXT NOT NULL,
      source TEXT NOT NULL,
      quantity REAL NOT NULL,
      serving_unit_id TEXT NOT NULL,
      nutrition_snapshot_json TEXT NOT NULL,
      trust_metadata_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
  `);
  db.run(
    `CREATE INDEX IF NOT EXISTS local_food_log_entries_date_idx ON local_food_log_entries (user_id, local_date);`,
  );
  db.run(`
    CREATE TABLE IF NOT EXISTS local_food_items (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      name TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS local_weight_check_ins (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      local_date TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
  `);
  db.run(`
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
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS sync_state (
      entity TEXT PRIMARY KEY NOT NULL,
      cursor TEXT,
      updated_at TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS deleted_records (
      id TEXT PRIMARY KEY NOT NULL,
      entity_name TEXT NOT NULL,
      record_id TEXT NOT NULL,
      deleted_at TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS local_store_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
}

export function createLocalStore(db: BunSQLiteDatabase<LocalSchema>): LocalStore {
  let activeUserId: string | null = null;

  async function setMeta(key: string, value: string): Promise<void> {
    await db
      .insert(localStoreMeta)
      .values({ key, value })
      .onConflictDoUpdate({ target: localStoreMeta.key, set: { value } });
  }

  function mapFoodLogRow(row: (typeof localFoodLogEntries.$inferSelect)): LocalFoodLogEntry {
    return {
      id: row.id,
      userId: row.userId,
      foodItemId: row.foodItemId ?? undefined,
      localDate: row.localDate,
      loggedAt: row.loggedAt,
      mealGroup: row.mealGroup,
      source: row.source,
      quantity: row.quantity,
      servingUnitId: row.servingUnitId,
      nutritionSnapshot: JSON.parse(row.nutritionSnapshotJson) as Record<string, unknown>,
      trustMetadata: JSON.parse(row.trustMetadataJson) as Record<string, unknown>,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    };
  }

  function mapWeightRow(row: (typeof localWeightCheckIns.$inferSelect)): LocalWeightCheckIn {
    const payload = JSON.parse(row.payloadJson) as {
      weight: number;
      unit: "kg" | "lb";
      source: "manual" | "health_kit" | "google_fit";
    };
    return {
      id: row.id,
      userId: row.userId,
      localDate: row.localDate,
      weight: payload.weight,
      unit: payload.unit,
      source: payload.source,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    };
  }

  return {
    async initializeLocalStore(userId: string, deviceId: string) {
      runLocalStoreMigrations(db);
      activeUserId = userId;
      const now = new Date().toISOString();
      await setMeta("userId", userId);
      await setMeta("deviceId", deviceId);
      await setMeta("initializedAt", now);
    },

    async insertOrUpdateFoodLogEntry(entry: LocalFoodLogEntry) {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      await db
        .insert(localFoodLogEntries)
        .values({
          id: entry.id,
          userId: entry.userId,
          foodItemId: entry.foodItemId ?? null,
          localDate: entry.localDate,
          loggedAt: entry.loggedAt,
          mealGroup: entry.mealGroup,
          source: entry.source,
          quantity: entry.quantity,
          servingUnitId: entry.servingUnitId,
          nutritionSnapshotJson: JSON.stringify(entry.nutritionSnapshot),
          trustMetadataJson: JSON.stringify(entry.trustMetadata),
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
          deletedAt: entry.deletedAt ?? null,
        })
        .onConflictDoUpdate({
          target: localFoodLogEntries.id,
          set: {
            foodItemId: entry.foodItemId ?? null,
            localDate: entry.localDate,
            loggedAt: entry.loggedAt,
            mealGroup: entry.mealGroup,
            source: entry.source,
            quantity: entry.quantity,
            servingUnitId: entry.servingUnitId,
            nutritionSnapshotJson: JSON.stringify(entry.nutritionSnapshot),
            trustMetadataJson: JSON.stringify(entry.trustMetadata),
            updatedAt: entry.updatedAt,
            deletedAt: entry.deletedAt ?? null,
          },
        });
    },

    async getFoodLogEntry(id: string) {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      const rows = await db
        .select()
        .from(localFoodLogEntries)
        .where(and(eq(localFoodLogEntries.id, id), eq(localFoodLogEntries.userId, activeUserId)));
      const row = rows[0];
      return row ? mapFoodLogRow(row) : null;
    },

    async listFoodLogEntriesForDate(date: string) {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      const rows = await db
        .select()
        .from(localFoodLogEntries)
        .where(
          and(
            eq(localFoodLogEntries.userId, activeUserId),
            eq(localFoodLogEntries.localDate, date),
            isNull(localFoodLogEntries.deletedAt),
          ),
        );

      return rows.map((row) => mapFoodLogRow(row));
    },

    async listRecentFoodLogEntries(limit: number) {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      const rows = await db
        .select()
        .from(localFoodLogEntries)
        .where(
          and(eq(localFoodLogEntries.userId, activeUserId), isNull(localFoodLogEntries.deletedAt)),
        )
        .orderBy(desc(localFoodLogEntries.loggedAt))
        .limit(limit);

      return rows.map((row) => mapFoodLogRow(row));
    },

    async listFoodLogEntriesInRange(startDate: string, endDate: string) {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      const rows = await db
        .select()
        .from(localFoodLogEntries)
        .where(
          and(
            eq(localFoodLogEntries.userId, activeUserId),
            gte(localFoodLogEntries.localDate, startDate),
            lte(localFoodLogEntries.localDate, endDate),
            isNull(localFoodLogEntries.deletedAt),
          ),
        )
        .orderBy(desc(localFoodLogEntries.localDate));

      return rows.map((row) => mapFoodLogRow(row));
    },

    async insertOrUpdateWeightCheckIn(entry: LocalWeightCheckIn) {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      await db
        .insert(localWeightCheckIns)
        .values({
          id: entry.id,
          userId: entry.userId,
          localDate: entry.localDate,
          payloadJson: JSON.stringify({
            weight: entry.weight,
            unit: entry.unit,
            source: entry.source,
          }),
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
          deletedAt: entry.deletedAt ?? null,
        })
        .onConflictDoUpdate({
          target: localWeightCheckIns.id,
          set: {
            localDate: entry.localDate,
            payloadJson: JSON.stringify({
              weight: entry.weight,
              unit: entry.unit,
              source: entry.source,
            }),
            updatedAt: entry.updatedAt,
            deletedAt: entry.deletedAt ?? null,
          },
        });
    },

    async getWeightCheckIn(id: string) {
      const rows = await db.select().from(localWeightCheckIns).where(eq(localWeightCheckIns.id, id));
      const row = rows[0];
      return row ? mapWeightRow(row) : null;
    },

    async listWeightCheckIns() {
      if (!activeUserId) {
        throw new Error("Local store not initialized");
      }

      const rows = await db
        .select()
        .from(localWeightCheckIns)
        .where(
          and(eq(localWeightCheckIns.userId, activeUserId), isNull(localWeightCheckIns.deletedAt)),
        )
        .orderBy(desc(localWeightCheckIns.localDate));

      return rows.map((row) => mapWeightRow(row));
    },

    async enqueuePendingMutation(mutation: ClientMutationEnvelope) {
      const id = randomUUID();
      const now = new Date().toISOString();

      await db.insert(pendingMutations).values({
        id,
        entityName: mutation.entityName,
        recordId: mutation.recordId,
        payloadJson: JSON.stringify(mutation.payload),
        updatedAt: mutation.updatedAt,
        deletedAt: mutation.deletedAt ?? null,
        clientRevision: mutation.clientRevision ?? null,
        status: "pending",
        lastError: null,
        createdAt: now,
      });

      return id;
    },

    async listPendingMutations() {
      const rows = await db.select().from(pendingMutations).where(eq(pendingMutations.status, "pending"));

      return rows.map(
        (row): PendingMutationRecord => ({
          id: row.id,
          entityName: row.entityName as ClientMutationEnvelope["entityName"],
          recordId: row.recordId,
          payload: JSON.parse(row.payloadJson) as Record<string, unknown>,
          updatedAt: row.updatedAt,
          deletedAt: row.deletedAt ?? undefined,
          clientRevision: row.clientRevision ?? undefined,
          status: row.status as PendingMutationRecord["status"],
          lastError: row.lastError,
          createdAt: row.createdAt,
        }),
      );
    },

    async markMutationSynced(mutationId: string) {
      await db
        .update(pendingMutations)
        .set({ status: "synced", lastError: null })
        .where(eq(pendingMutations.id, mutationId));
    },

    async markMutationFailed(mutationId: string, error: string) {
      await db
        .update(pendingMutations)
        .set({ status: "failed", lastError: error })
        .where(eq(pendingMutations.id, mutationId));
    },

    async getSyncCursor(entity: SyncableEntityName) {
      const rows = await db.select().from(syncState).where(eq(syncState.entity, entity));
      return rows[0]?.cursor ?? null;
    },

    async setSyncCursor(entity: SyncableEntityName, cursor: string | null) {
      const now = new Date().toISOString();
      await db
        .insert(syncState)
        .values({ entity, cursor, updatedAt: now })
        .onConflictDoUpdate({ target: syncState.entity, set: { cursor, updatedAt: now } });
    },

    async recordDeletedRecord(
      entityName: SyncableEntityName,
      recordId: string,
      deletedAt: string,
    ) {
      const id = randomUUID();
      await db.insert(deletedRecords).values({
        id,
        entityName,
        recordId,
        deletedAt,
      });
    },

    async wipeLocalStore() {
      db.run(`DELETE FROM local_food_log_entries`);
      db.run(`DELETE FROM local_food_items`);
      db.run(`DELETE FROM local_weight_check_ins`);
      db.run(`DELETE FROM pending_mutations`);
      db.run(`DELETE FROM sync_state`);
      db.run(`DELETE FROM deleted_records`);
      db.run(`DELETE FROM local_store_meta`);
      activeUserId = null;
    },
  };
}

/** @deprecated Use createLocalStore */
export const createLocalStoreFromDriver = createLocalStore;
