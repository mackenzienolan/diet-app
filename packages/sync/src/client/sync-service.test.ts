import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { describe, expect, test } from "bun:test";
import { foodServingUnitId } from "@diet-app/domain";
import type { PullChangesResponse, PushChangesRequest, PushChangesResponse } from "../index";
import { createSyncService } from "./sync-service";
import { createLocalStore, type LocalSchema } from "../local/store";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const DEVICE_ID = "22222222-2222-4222-8222-222222222222";
const SERVING_UNIT_ID = foodServingUnitId("33333333-3333-4333-8333-333333333333");

type TestApi = {
  pushChanges: (request: PushChangesRequest) => Promise<PushChangesResponse>;
  pullChanges: (since: string | null) => Promise<PullChangesResponse>;
  getIsOnline?: () => boolean;
};

function createTestSyncService(api: TestApi) {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite) as BunSQLiteDatabase<LocalSchema>;
  const store = createLocalStore(db);
  const service = createSyncService({
    store,
    api,
    deviceId: DEVICE_ID,
    getIsOnline: api.getIsOnline ?? (() => true),
    backoffMs: 10,
  });
  return { store, service };
}

describe("sync service", () => {
  test("retries after failed push and accepts on recovery", async () => {
    let pushAttempts = 0;
    const { store, service } = createTestSyncService({
      pushChanges: async () => {
        pushAttempts += 1;
        if (pushAttempts === 1) {
          throw new Error("network down");
        }
        return {
          accepted: ["44444444-4444-4444-8444-444444444444"],
          conflicts: [],
          serverTime: new Date().toISOString(),
        };
      },
      pullChanges: async () => ({
        changes: [],
        deletions: [],
        cursor: new Date().toISOString(),
        hasMore: false,
      }),
    });

    await store.initializeLocalStore(USER_ID, DEVICE_ID);
    await store.enqueuePendingMutation({
      entityName: "food_log_entry",
      recordId: "44444444-4444-4444-8444-444444444444",
      payload: {},
      updatedAt: new Date().toISOString(),
    });

    const first = await service.syncNow();
    expect(first).toBe(false);
    expect(service.getState().status).toBe("failed");

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(pushAttempts).toBeGreaterThan(1);
    expect(service.getState().status).toBe("idle");
  });

  test("marks offline when network unavailable", async () => {
    const { store, service } = createTestSyncService({
      getIsOnline: () => false,
      pushChanges: async () => ({
        accepted: [],
        conflicts: [],
        serverTime: new Date().toISOString(),
      }),
      pullChanges: async () => ({
        changes: [],
        deletions: [],
        cursor: new Date().toISOString(),
        hasMore: false,
      }),
    });

    await store.initializeLocalStore(USER_ID, DEVICE_ID);
    const ok = await service.syncNow();
    expect(ok).toBe(false);
    expect(service.getState().status).toBe("offline");
  });

  test("merges pulled remote entry", async () => {
    const now = "2026-06-30T12:00:00.000Z";
    const entryId = "55555555-5555-4555-8555-555555555555";
    const { store, service } = createTestSyncService({
      pushChanges: async () => ({
        accepted: [],
        conflicts: [],
        serverTime: now,
      }),
      pullChanges: async () => ({
        changes: [
          {
            entityName: "food_log_entry",
            recordId: entryId,
            payload: {
              id: entryId,
              userId: USER_ID,
              localDate: "2026-06-30",
              loggedAt: now,
              mealGroup: "lunch",
              source: "usda",
              quantity: 1,
              servingUnitId: SERVING_UNIT_ID,
              nutritionSnapshot: {
                servingQuantity: 1,
                servingUnit: { id: SERVING_UNIT_ID, name: "serving" },
                macros: {
                  calories: 100,
                  proteinGrams: 5,
                  carbohydrateGrams: 10,
                  fatGrams: 2,
                },
                capturedAt: now,
                foodName: "Apple",
              },
              trustMetadata: {
                sourceType: "usda",
                sourceExternalId: "1",
                importedAt: now,
                confidence: "high",
                verificationLevel: "public_database",
              },
              createdAt: now,
              updatedAt: now,
              deletedAt: null,
            },
            updatedAt: now,
            deletedAt: null,
          },
        ],
        deletions: [],
        cursor: now,
        hasMore: false,
      }),
    });

    await store.initializeLocalStore(USER_ID, DEVICE_ID);
    await service.syncNow();

    const entry = await store.getFoodLogEntry(entryId);
    expect(entry?.mealGroup).toBe("lunch");
  });
});
