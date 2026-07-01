import { describe, expect, test } from "bun:test";
import { foodServingUnitId } from "@diet-app/domain";
import {
  createApp,
  createMemoryFoodStore,
  createMemoryProfileStore,
  createMemorySyncStore,
  createTestAuth,
} from "../app";

const NOW = "2026-06-30T12:00:00.000Z";
const SERVING_UNIT_ID = foodServingUnitId("33333333-3333-4333-8333-333333333333");
const OTHER_USER_ID = "99999999-9999-4999-8999-999999999999";

function buildEntryPayload(userId: string, entryId: string) {
  return {
    id: entryId,
    userId,
    localDate: "2026-06-30",
    loggedAt: NOW,
    mealGroup: "breakfast",
    source: "manual_quick_add",
    quantity: 1,
    servingUnitId: SERVING_UNIT_ID,
    nutritionSnapshot: {
      servingQuantity: 1,
      servingUnit: { id: SERVING_UNIT_ID, name: "serving" },
      macros: {
        calories: 150,
        proteinGrams: 10,
        carbohydrateGrams: 5,
        fatGrams: 8,
      },
      capturedAt: NOW,
      foodName: "Quick snack",
    },
    trustMetadata: {
      sourceType: "manual_quick_add",
      importedAt: NOW,
      confidence: "unknown",
      verificationLevel: "estimated",
    },
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  };
}

async function authHeaders(app: ReturnType<typeof createApp>, email: string) {
  const signUp = await app.request("/api/auth/sign-up/email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "securepass123",
      name: "Sync User",
    }),
  });
  const body = (await signUp.json()) as { token?: string };
  return { Authorization: `Bearer ${body.token}` };
}

describe("sync routes", () => {
  const profileStore = createMemoryProfileStore();
  const auth = createTestAuth();
  const foodStore = createMemoryFoodStore();
  const syncStore = createMemorySyncStore();
  const app = createApp({ auth, profileStore, foodStore, syncStore });

  test("POST /v1/sync/push creates entry", async () => {
    const headers = await authHeaders(app, "sync-create@example.com");
    const me = await app.request("/v1/me", { headers });
    const { user } = (await me.json()) as { user: { id: string } };
    const entryId = "44444444-4444-4444-8444-444444444444";

    const response = await app.request("/v1/sync/push", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: "22222222-2222-4222-8222-222222222222",
        mutations: [
          {
            entityName: "food_log_entry",
            recordId: entryId,
            payload: buildEntryPayload(user.id, entryId),
            updatedAt: NOW,
          },
        ],
      }),
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { accepted: string[] };
    expect(body.accepted).toContain(entryId);
  });

  test("POST /v1/sync/push rejects another user's entry", async () => {
    const headers = await authHeaders(app, "sync-reject@example.com");
    const entryId = "55555555-5555-4555-8555-555555555555";

    const response = await app.request("/v1/sync/push", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: "22222222-2222-4222-8222-222222222222",
        mutations: [
          {
            entityName: "food_log_entry",
            recordId: entryId,
            payload: buildEntryPayload(OTHER_USER_ID, entryId),
            updatedAt: NOW,
          },
        ],
      }),
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { accepted: string[]; conflicts: Array<{ recordId: string }> };
    expect(body.accepted).toHaveLength(0);
    expect(body.conflicts[0]?.recordId).toBe(entryId);
  });

  test("POST /v1/sync/push update and delete", async () => {
    const headers = await authHeaders(app, "sync-update@example.com");
    const me = await app.request("/v1/me", { headers });
    const { user } = (await me.json()) as { user: { id: string } };
    const entryId = "66666666-6666-4666-8666-666666666666";
    const payload = buildEntryPayload(user.id, entryId);

    await app.request("/v1/sync/push", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: "22222222-2222-4222-8222-222222222222",
        mutations: [
          { entityName: "food_log_entry", recordId: entryId, payload, updatedAt: NOW },
        ],
      }),
    });

    const updatedAt = "2026-06-30T13:00:00.000Z";
    const updateResponse = await app.request("/v1/sync/push", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: "22222222-2222-4222-8222-222222222222",
        mutations: [
          {
            entityName: "food_log_entry",
            recordId: entryId,
            payload: { ...payload, quantity: 2, updatedAt },
            updatedAt,
          },
        ],
      }),
    });
    expect(updateResponse.status).toBe(200);

    const deletedAt = "2026-06-30T14:00:00.000Z";
    const deleteResponse = await app.request("/v1/sync/push", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: "22222222-2222-4222-8222-222222222222",
        mutations: [
          {
            entityName: "food_log_entry",
            recordId: entryId,
            payload: { ...payload, quantity: 2, updatedAt: deletedAt, deletedAt },
            updatedAt: deletedAt,
            deletedAt,
          },
        ],
      }),
    });
    expect(deleteResponse.status).toBe(200);
  });

  test("GET /v1/sync/pull returns changes after cursor", async () => {
    const headers = await authHeaders(app, "sync-pull@example.com");
    const me = await app.request("/v1/me", { headers });
    const { user } = (await me.json()) as { user: { id: string } };
    const entryId = "77777777-7777-4777-8777-777777777777";

    await app.request("/v1/sync/push", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: "22222222-2222-4222-8222-222222222222",
        mutations: [
          {
            entityName: "food_log_entry",
            recordId: entryId,
            payload: buildEntryPayload(user.id, entryId),
            updatedAt: NOW,
          },
        ],
      }),
    });

    const pullResponse = await app.request(`/v1/sync/pull?since=${encodeURIComponent("2026-06-29T00:00:00.000Z")}`, {
      headers,
    });
    expect(pullResponse.status).toBe(200);
    const body = (await pullResponse.json()) as { changes: Array<{ recordId: string }> };
    expect(body.changes.some((change) => change.recordId === entryId)).toBe(true);
  });
});
