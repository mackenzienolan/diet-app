import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "bun:test";
import { pendingMutations } from "./schema";
import { createLocalStore, type LocalSchema } from "./store";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const DEVICE_ID = "22222222-2222-4222-8222-222222222222";
const SERVING_UNIT_ID = "33333333-3333-4333-8333-333333333333";

function createTestStore() {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite) as BunSQLiteDatabase<LocalSchema>;
  return { db, store: createLocalStore(db) };
}

describe("local store adapter", () => {
  test("initialize, insert diary entry, list by date, enqueue mutation, and wipe", async () => {
    const { db, store } = createTestStore();

    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    const entryId = "44444444-4444-4444-8444-444444444444";
    const now = new Date().toISOString();

    await store.insertOrUpdateFoodLogEntry({
      id: entryId,
      userId: USER_ID,
      localDate: "2026-06-30",
      loggedAt: now,
      mealGroup: "breakfast",
      source: "usda",
      quantity: 1,
      servingUnitId: SERVING_UNIT_ID,
      nutritionSnapshot: { calories: 250 },
      trustMetadata: { confidence: "high", sourceType: "usda" },
      createdAt: now,
      updatedAt: now,
    });

    const entries = await store.listFoodLogEntriesForDate("2026-06-30");
    expect(entries).toHaveLength(1);
    expect(entries[0]?.id).toBe(entryId);

    const mutationId = await store.enqueuePendingMutation({
      entityName: "food_log_entry",
      recordId: entryId,
      payload: { id: entryId },
      updatedAt: now,
    });

    const pending = await store.listPendingMutations();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.id).toBe(mutationId);

    await store.markMutationSynced(mutationId);
    expect(await store.listPendingMutations()).toHaveLength(0);

    await store.setSyncCursor("food_log_entry", now);

    await store.wipeLocalStore();
    await expect(store.listFoodLogEntriesForDate("2026-06-30")).rejects.toThrow(
      "Local store not initialized",
    );

    void db;
  });

  test("markMutationFailed stores error", async () => {
    const { db, store } = createTestStore();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    const mutationId = await store.enqueuePendingMutation({
      entityName: "food_log_entry",
      recordId: "55555555-5555-4555-8555-555555555555",
      payload: {},
      updatedAt: new Date().toISOString(),
    });

    await store.markMutationFailed(mutationId, "network timeout");
    const failed = await db.select().from(pendingMutations).where(eq(pendingMutations.id, mutationId));
    expect(failed[0]?.status).toBe("failed");
    expect(failed[0]?.lastError).toBe("network timeout");
  });
});
