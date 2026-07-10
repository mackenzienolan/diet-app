import { Database } from "bun:sqlite";
import { drizzle, type BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { describe, expect, test } from "bun:test";
import { createWeightCheckInRepository } from "./repository";
import { createLocalStore, type LocalSchema } from "../local/store";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const DEVICE_ID = "22222222-2222-4222-8222-222222222222";

function createTestRepo() {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite) as BunSQLiteDatabase<LocalSchema>;
  const store = createLocalStore(db);
  const repo = createWeightCheckInRepository(store);
  return { store, repo };
}

describe("weight check-in repository", () => {
  test("create, list, edit, and delete check-ins", async () => {
    const { store, repo } = createTestRepo();
    await store.initializeLocalStore(USER_ID, DEVICE_ID);

    const created = await repo.createWeightCheckIn({
      userId: USER_ID,
      localDate: "2026-07-01",
      weight: 180,
      unit: "lb",
    });

    let listed = await repo.listWeightCheckIns();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.weight).toBe(180);

    const updated = await repo.updateWeightCheckIn(created.id, { weight: 179.5 });
    expect(updated.weight).toBe(179.5);

    listed = await repo.listWeightCheckIns();
    expect(listed[0]?.weight).toBe(179.5);

    await repo.deleteWeightCheckIn(created.id);
    listed = await repo.listWeightCheckIns();
    expect(listed).toHaveLength(0);

    const pending = await store.listPendingMutations();
    expect(pending.some((item) => item.entityName === "weight_check_in")).toBe(true);
  });
});
