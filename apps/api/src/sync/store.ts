import { and, asc, eq, gt } from "drizzle-orm";
import { createDb, deletedRecords, foodLogEntries } from "@diet-app/db";
import type { FoodLogEntry } from "@diet-app/domain";
import { foodLogEntrySchema } from "@diet-app/domain";
import type { ClientMutationEnvelope, DeletedRecord, PulledEntityChange } from "@diet-app/sync";
import { shouldRejectStaleUpdate } from "@diet-app/sync";

export type Db = ReturnType<typeof createDb>;

export type FoodLogEntryRecord = {
  id: string;
  userId: string;
  foodItemId: string | null;
  localDate: string;
  loggedAt: string;
  mealGroup: string;
  source: string;
  quantity: number;
  servingUnitId: string;
  nutritionSnapshot: Record<string, unknown>;
  trustMetadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type SyncPushResult = {
  accepted: string[];
  conflicts: Array<{
    entityName: "food_log_entry";
    recordId: string;
    reason: "server_newer" | "invalid_nutrition_snapshot";
    message: string;
    serverUpdatedAt?: string;
    clientUpdatedAt: string;
  }>;
};

export type SyncStore = {
  pushFoodLogMutations: (userId: string, mutations: ClientMutationEnvelope[]) => Promise<SyncPushResult>;
  pullFoodLogChanges: (
    userId: string,
    since: string | null,
    limit?: number,
  ) => Promise<{
    changes: PulledEntityChange[];
    deletions: DeletedRecord[];
    cursor: string;
    hasMore: boolean;
  }>;
};

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapRow(row: typeof foodLogEntries.$inferSelect): FoodLogEntryRecord {
  return {
    id: row.id,
    userId: row.userId,
    foodItemId: row.foodItemId,
    localDate: row.localDate,
    loggedAt: toIso(row.loggedAt),
    mealGroup: row.mealGroup,
    source: row.source,
    quantity: Number(row.quantity),
    servingUnitId: row.servingUnitId,
    nutritionSnapshot: row.nutritionSnapshot as Record<string, unknown>,
    trustMetadata: row.trustMetadata as Record<string, unknown>,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    deletedAt: row.deletedAt ? toIso(row.deletedAt) : null,
  };
}

function toPayload(record: FoodLogEntryRecord): Record<string, unknown> {
  return foodLogEntrySchema.parse({
    id: record.id,
    userId: record.userId,
    foodItemId: record.foodItemId ?? undefined,
    localDate: record.localDate,
    loggedAt: record.loggedAt,
    mealGroup: record.mealGroup,
    source: record.source,
    quantity: record.quantity,
    servingUnitId: record.servingUnitId,
    nutritionSnapshot: record.nutritionSnapshot,
    trustMetadata: record.trustMetadata,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    deletedAt: record.deletedAt,
  });
}

export function createDrizzleSyncStore(db: Db): SyncStore {
  return {
    async pushFoodLogMutations(userId, mutations) {
      const accepted: string[] = [];
      const conflicts: SyncPushResult["conflicts"] = [];

      for (const mutation of mutations) {
        if (mutation.entityName !== "food_log_entry") continue;

        let parsed: FoodLogEntry;
        try {
          parsed = foodLogEntrySchema.parse(mutation.payload);
        } catch {
          conflicts.push({
            entityName: "food_log_entry",
            recordId: mutation.recordId,
            reason: "invalid_nutrition_snapshot",
            message: "Invalid food log entry payload",
            clientUpdatedAt: mutation.updatedAt,
          });
          continue;
        }

        if (parsed.userId !== userId) {
          conflicts.push({
            entityName: "food_log_entry",
            recordId: mutation.recordId,
            reason: "server_newer",
            message: "Cannot sync entries for another user",
            clientUpdatedAt: mutation.updatedAt,
          });
          continue;
        }

        const existingRows = await db
          .select()
          .from(foodLogEntries)
          .where(eq(foodLogEntries.id, mutation.recordId));
        const existing = existingRows[0];

        if (
          existing &&
          shouldRejectStaleUpdate({
            existingUpdatedAt: toIso(existing.updatedAt),
            incomingUpdatedAt: mutation.updatedAt,
            existingDeletedAt: existing.deletedAt ? toIso(existing.deletedAt) : null,
            incomingDeletedAt: mutation.deletedAt ?? null,
          })
        ) {
          conflicts.push({
            entityName: "food_log_entry",
            recordId: mutation.recordId,
            reason: "server_newer",
            message: "Server has a newer version of this entry",
            serverUpdatedAt: toIso(existing.updatedAt),
            clientUpdatedAt: mutation.updatedAt,
          });
          continue;
        }

        const values = {
          id: parsed.id,
          userId: parsed.userId,
          foodItemId: parsed.foodItemId ?? null,
          localDate: parsed.localDate,
          loggedAt: new Date(parsed.loggedAt),
          mealGroup: parsed.mealGroup,
          source: parsed.source,
          quantity: parsed.quantity.toString(),
          servingUnitId: parsed.servingUnitId,
          nutritionSnapshot: parsed.nutritionSnapshot,
          trustMetadata: parsed.trustMetadata,
          createdAt: existing ? existing.createdAt : new Date(parsed.createdAt),
          updatedAt: new Date(parsed.updatedAt),
          deletedAt: parsed.deletedAt ? new Date(parsed.deletedAt) : null,
        };

        if (existing) {
          await db.update(foodLogEntries).set(values).where(eq(foodLogEntries.id, parsed.id));
        } else {
          await db.insert(foodLogEntries).values(values);
        }

        if (parsed.deletedAt) {
          await db
            .insert(deletedRecords)
            .values({
              userId,
              entityName: "food_log_entry",
              recordId: parsed.id,
              deletedAt: new Date(parsed.deletedAt),
            })
            .onConflictDoNothing();
        }

        accepted.push(mutation.recordId);
      }

      return { accepted, conflicts };
    },

    async pullFoodLogChanges(userId, since, limit = 100) {
      const sinceDate = since ? new Date(since) : new Date(0);
      const rows = await db
        .select()
        .from(foodLogEntries)
        .where(and(eq(foodLogEntries.userId, userId), gt(foodLogEntries.updatedAt, sinceDate)))
        .orderBy(asc(foodLogEntries.updatedAt))
        .limit(limit + 1);

      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const changes: PulledEntityChange[] = page.map((row) => {
        const record = mapRow(row);
        return {
          entityName: "food_log_entry",
          recordId: record.id,
          payload: toPayload(record),
          updatedAt: record.updatedAt,
          deletedAt: record.deletedAt,
        };
      });

      const deletionRows = await db
        .select()
        .from(deletedRecords)
        .where(
          and(
            eq(deletedRecords.userId, userId),
            eq(deletedRecords.entityName, "food_log_entry"),
            gt(deletedRecords.deletedAt, sinceDate),
          ),
        )
        .orderBy(asc(deletedRecords.deletedAt))
        .limit(limit);

      const deletions: DeletedRecord[] = deletionRows.map((row) => ({
        entityName: "food_log_entry",
        recordId: row.recordId,
        deletedAt: toIso(row.deletedAt),
      }));

      const cursor =
        changes.length > 0
          ? changes[changes.length - 1]!.updatedAt
          : since ?? new Date().toISOString();

      return { changes, deletions, cursor, hasMore };
    },
  };
}

export function createMemorySyncStore(): SyncStore {
  const entries = new Map<string, FoodLogEntryRecord>();
  const deletions = new Map<string, DeletedRecord>();

  return {
    async pushFoodLogMutations(userId, mutations) {
      const accepted: string[] = [];
      const conflicts: SyncPushResult["conflicts"] = [];

      for (const mutation of mutations) {
        if (mutation.entityName !== "food_log_entry") continue;

        let parsed: FoodLogEntry;
        try {
          parsed = foodLogEntrySchema.parse(mutation.payload);
        } catch {
          conflicts.push({
            entityName: "food_log_entry",
            recordId: mutation.recordId,
            reason: "invalid_nutrition_snapshot",
            message: "Invalid food log entry payload",
            clientUpdatedAt: mutation.updatedAt,
          });
          continue;
        }

        if (parsed.userId !== userId) {
          conflicts.push({
            entityName: "food_log_entry",
            recordId: mutation.recordId,
            reason: "server_newer",
            message: "Cannot sync entries for another user",
            clientUpdatedAt: mutation.updatedAt,
          });
          continue;
        }

        const existing = entries.get(mutation.recordId);
        if (
          existing &&
          shouldRejectStaleUpdate({
            existingUpdatedAt: existing.updatedAt,
            incomingUpdatedAt: mutation.updatedAt,
            existingDeletedAt: existing.deletedAt,
            incomingDeletedAt: mutation.deletedAt ?? null,
          })
        ) {
          conflicts.push({
            entityName: "food_log_entry",
            recordId: mutation.recordId,
            reason: "server_newer",
            message: "Server has a newer version of this entry",
            serverUpdatedAt: existing.updatedAt,
            clientUpdatedAt: mutation.updatedAt,
          });
          continue;
        }

        const record: FoodLogEntryRecord = {
          id: parsed.id,
          userId: parsed.userId,
          foodItemId: parsed.foodItemId ?? null,
          localDate: parsed.localDate,
          loggedAt: parsed.loggedAt,
          mealGroup: parsed.mealGroup,
          source: parsed.source,
          quantity: parsed.quantity,
          servingUnitId: parsed.servingUnitId,
          nutritionSnapshot: parsed.nutritionSnapshot,
          trustMetadata: parsed.trustMetadata,
          createdAt: existing?.createdAt ?? parsed.createdAt,
          updatedAt: parsed.updatedAt,
          deletedAt: parsed.deletedAt ?? null,
        };
        entries.set(record.id, record);

        if (parsed.deletedAt) {
          deletions.set(record.id, {
            entityName: "food_log_entry",
            recordId: record.id,
            deletedAt: parsed.deletedAt,
          });
        }

        accepted.push(mutation.recordId);
      }

      return { accepted, conflicts };
    },

    async pullFoodLogChanges(userId, since, limit = 100) {
      const sinceMs = since ? Date.parse(since) : 0;
      const changes = [...entries.values()]
        .filter((entry) => entry.userId === userId && Date.parse(entry.updatedAt) > sinceMs)
        .sort((a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt))
        .slice(0, limit)
        .map((record) => ({
          entityName: "food_log_entry" as const,
          recordId: record.id,
          payload: toPayload(record),
          updatedAt: record.updatedAt,
          deletedAt: record.deletedAt,
        }));

      const deletionList = [...deletions.values()].filter(
        (item) => Date.parse(item.deletedAt) > sinceMs,
      );

      const cursor =
        changes.length > 0
          ? changes[changes.length - 1]!.updatedAt
          : since ?? new Date().toISOString();

      return {
        changes,
        deletions: deletionList,
        cursor,
        hasMore: false,
      };
    },
  };
}

export function createSyncStoreFromEnv(): SyncStore {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return createMemorySyncStore();
  }
  return createDrizzleSyncStore(createDb(connectionString));
}
