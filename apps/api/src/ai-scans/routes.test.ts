import { describe, expect, test } from "bun:test";
import { createMockMealPhotoProvider } from "@diet-app/service-ai";
import {
  createApp,
  createMemoryFoodStore,
  createMemoryProfileStore,
  createMemorySyncStore,
  createTestAuth,
} from "../app";
import { createMemoryAiScanStore } from "./store";

async function authHeaders(app: ReturnType<typeof createApp>, email: string) {
  const signUp = await app.request("/api/auth/sign-up/email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "securepass123",
      name: "AI Scan User",
    }),
  });
  const body = (await signUp.json()) as { token?: string };
  return { Authorization: `Bearer ${body.token}` };
}

function createTestApp(aiScanStore = createMemoryAiScanStore()) {
  const profileStore = createMemoryProfileStore();
  const auth = createTestAuth();
  const foodStore = createMemoryFoodStore();
  const syncStore = createMemorySyncStore();
  return createApp({
    auth,
    profileStore,
    foodStore,
    syncStore,
    aiScanStore,
    aiScanProvider: createMockMealPhotoProvider(),
    aiScanProcessInline: true,
  });
}

describe("ai scan routes", () => {
  test("POST /v1/ai-scans creates pending scan", async () => {
    const app = createTestApp();
    const headers = await authHeaders(app, "ai-create@example.com");

    const response = await app.request("/v1/ai-scans", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        contentType: "image/jpeg",
        byteSize: 2048,
        mealGroup: "lunch",
        localDate: "2026-06-30",
      }),
    });

    expect(response.status).toBe(201);
    const body = (await response.json()) as { scan: { status: string }; uploadUrl?: string };
    expect(body.scan.status).toBe("pending");
    expect(body.uploadUrl).toBeDefined();
  });

  test("GET /v1/ai-scans/:id returns completed scan after processing", async () => {
    const app = createTestApp();
    const headers = await authHeaders(app, "ai-status@example.com");

    const created = await app.request("/v1/ai-scans", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: "image/jpeg", byteSize: 1024 }),
    });
    const { scan } = (await created.json()) as { scan: { id: string } };

    let status = "pending";
    for (let attempt = 0; attempt < 20 && status !== "completed"; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 25));
      const poll = await app.request(`/v1/ai-scans/${scan.id}`, { headers });
      const body = (await poll.json()) as { scan: { status: string } };
      status = body.scan.status;
    }

    expect(status).toBe("completed");
  });

  test("POST confirm and reject lifecycle", async () => {
    const app = createTestApp();
    const headers = await authHeaders(app, "ai-confirm@example.com");

    const created = await app.request("/v1/ai-scans", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: "image/jpeg", byteSize: 1024 }),
    });
    const { scan } = (await created.json()) as { scan: { id: string } };

    let completedScan: { status: string; detectedDraftItems: unknown[] } | null = null;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 25));
      const poll = await app.request(`/v1/ai-scans/${scan.id}`, { headers });
      const body = (await poll.json()) as {
        scan: { status: string; detectedDraftItems: unknown[] };
      };
      if (body.scan.status === "completed") {
        completedScan = body.scan;
        break;
      }
    }
    expect(completedScan?.detectedDraftItems.length).toBeGreaterThan(0);

    const item = completedScan!.detectedDraftItems[0] as Record<string, unknown>;
    const confirm = await app.request(`/v1/ai-scans/${scan.id}/confirm`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [item],
        mealGroup: "lunch",
        localDate: "2026-06-30",
        finalLogEntryIds: ["77777777-7777-4777-8777-777777777777"],
      }),
    });
    expect(confirm.status).toBe(200);
    const confirmed = (await confirm.json()) as { scan: { status: string } };
    expect(confirmed.scan.status).toBe("confirmed");

    const rejectApp = createTestApp();
    const rejectHeaders = await authHeaders(rejectApp, "ai-reject@example.com");
    const rejectCreated = await rejectApp.request("/v1/ai-scans", {
      method: "POST",
      headers: { ...rejectHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: "image/jpeg", byteSize: 1024 }),
    });
    const rejectScan = (await rejectCreated.json()) as { scan: { id: string } };
    const rejected = await rejectApp.request(`/v1/ai-scans/${rejectScan.scan.id}/reject`, {
      method: "POST",
      headers: { ...rejectHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Not my meal" }),
    });
    expect(rejected.status).toBe(200);
  });

  test("returns 401 when unauthorized", async () => {
    const app = createTestApp();
    const response = await app.request("/v1/ai-scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: "image/jpeg", byteSize: 1024 }),
    });
    expect(response.status).toBe(401);
  });

  test("returns 429 when scan limit exceeded", async () => {
    const store = createMemoryAiScanStore();
    const app = createTestApp(store);
    const headers = await authHeaders(app, "ai-limit@example.com");
    const me = await app.request("/v1/me", { headers });
    const { user } = (await me.json()) as { user: { id: string } };

  const memoryStore = store as ReturnType<typeof createMemoryAiScanStore> & {
      entitlements: Map<string, { userId: string; aiScanLimit: number; aiScansUsed: number }>;
    };
    memoryStore.entitlements.set(user.id, {
      userId: user.id,
      aiScanLimit: 1,
      aiScansUsed: 1,
    });

    const response = await app.request("/v1/ai-scans", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: "image/jpeg", byteSize: 1024 }),
    });
    expect(response.status).toBe(429);
  });

  test("returns 503 when AI scans disabled", async () => {
    const previous = process.env.AI_SCANS_DISABLED;
    process.env.AI_SCANS_DISABLED = "true";
    const app = createTestApp();
    const headers = await authHeaders(app, "ai-disabled@example.com");
    const response = await app.request("/v1/ai-scans", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: "image/jpeg", byteSize: 1024 }),
    });
    expect(response.status).toBe(503);
    if (previous === undefined) delete process.env.AI_SCANS_DISABLED;
    else process.env.AI_SCANS_DISABLED = previous;
  });
});
