import { describe, expect, test } from "bun:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEARCH_MAX_LIMIT } from "@diet-app/domain";
import { mapUsdaRecord } from "@diet-app/service-food-imports";
import { mapOffProduct } from "@diet-app/service-food-imports";
import { createApp, createMemoryFoodStore, createMemoryProfileStore, createTestAuth } from "../app";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const offFixturePath = path.resolve(
  __dirname,
  "../../../../services/food-imports/fixtures/off-product-sample.json",
);

async function authHeaders(app: ReturnType<typeof createApp>, email: string) {
  const signUp = await app.request("/api/auth/sign-up/email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "securepass123",
      name: "Food User",
    }),
  });
  const body = (await signUp.json()) as { token?: string };
  return { Authorization: `Bearer ${body.token}` };
}

describe("food routes", () => {
  const profileStore = createMemoryProfileStore();
  const auth = createTestAuth();
  const foodStore = createMemoryFoodStore();

  const app = createApp({
    auth,
    profileStore,
    foodStore,
  });

  test("GET /v1/foods/search rejects empty query", async () => {
    const response = await app.request("/v1/foods/search?q=a");
    expect(response.status).toBe(400);
  });

  test("GET /v1/foods/search rejects abusive limit", async () => {
    const response = await app.request(`/v1/foods/search?q=apple&limit=${SEARCH_MAX_LIMIT + 10}`);
    expect(response.status).toBe(400);
  });

  test("GET /v1/foods/search returns source metadata", async () => {
    await foodStore.seedPublicFood(
      mapUsdaRecord({
        fdcId: 171688,
        description: "Apple, raw, with skin",
        foodNutrients: [{ nutrientId: 1008, value: 52 }],
        servingSize: 100,
        servingSizeUnit: "g",
      }),
    );

    const response = await app.request("/v1/foods/search?q=apple");
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      results: Array<{ name: string; sourceType: string; sourceLabel: string; confidence: string }>;
    };
    expect(body.results.length).toBeGreaterThan(0);
    expect(body.results[0]?.sourceType).toBe("usda");
    expect(body.results[0]?.sourceLabel).toBe("USDA");
    expect(body.results[0]?.confidence).toBe("high");
  });

  test("GET /v1/foods/search supports typo-tolerant match", async () => {
    await foodStore.seedPublicFood(
      mapUsdaRecord({
        fdcId: 173410,
        description: "Banana, raw",
        foodNutrients: [{ nutrientId: 1008, value: 89 }],
      }),
    );

    const response = await app.request("/v1/foods/search?q=bananna");
    expect(response.status).toBe(200);
    const body = (await response.json()) as { results: Array<{ name: string }> };
    expect(body.results.some((item) => item.name.includes("Banana"))).toBe(true);
  });

  test("GET /v1/foods/barcode/:barcode returns local hit", async () => {
    const offPayload = JSON.parse(await Bun.file(offFixturePath).text());
    const record = mapOffProduct(offPayload)!;
    await foodStore.seedPublicFood(record);

    const response = await app.request(`/v1/foods/barcode/${record.barcode}`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status: string; cached: boolean; food: { name: string } };
    expect(body.status).toBe("found");
    expect(body.cached).toBe(true);
    expect(body.food.name).toBe("Nutella");
  });

  test("GET /v1/foods/barcode/:barcode uses external fixture hit", async () => {
    const offPayload = JSON.parse(await Bun.file(offFixturePath).text());
    const { createFoodRoutes } = await import("./routes");
    const { Hono } = await import("hono");
    const isolatedStore = createMemoryFoodStore();
    const isolated = new Hono().route(
      "/",
      createFoodRoutes({
        auth,
        profileStore,
        foodStore: isolatedStore,
        offFixtureLoader: async (barcode) =>
          barcode === "3017620422003" ? offPayload : null,
      }),
    );

    const response = await isolated.request("/v1/foods/barcode/3017620422003");
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status: string; cached: boolean; food: { sourceType: string } };
    expect(body.status).toBe("found");
    expect(body.cached).toBe(false);
    expect(body.food.sourceType).toBe("open_food_facts");
  });

  test("GET /v1/foods/barcode/:barcode returns not found", async () => {
    const isolatedStore = createMemoryFoodStore();
    const { createFoodRoutes } = await import("./routes");
    const { Hono } = await import("hono");
    const isolated = new Hono().route(
      "/",
      createFoodRoutes({
        auth,
        profileStore,
        foodStore: isolatedStore,
        offFixtureLoader: async () => ({ status: 0 }),
      }),
    );

    const response = await isolated.request("/v1/foods/barcode/3017620422003");
    expect(response.status).toBe(404);
    const body = (await response.json()) as { status: string; canCreatePrivate: boolean };
    expect(body.status).toBe("not_found");
    expect(body.canCreatePrivate).toBe(true);
  });

  test("GET /v1/foods/barcode/:barcode rejects invalid barcode", async () => {
    const response = await app.request("/v1/foods/barcode/not-a-barcode");
    expect(response.status).toBe(400);
    const body = (await response.json()) as { status: string };
    expect(body.status).toBe("invalid_barcode");
  });

  test("POST /v1/foods/private requires auth", async () => {
    const response = await app.request("/v1/foods/private", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "My snack",
        servingQuantity: 1,
        macros: { calories: 100, proteinGrams: 5, carbohydrateGrams: 10, fatGrams: 3 },
      }),
    });
    expect(response.status).toBe(401);
  });

  test("POST /v1/foods/private creates user-private food", async () => {
    const headers = await authHeaders(app, "private-food@example.com");
    const response = await app.request("/v1/foods/private", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "My smoothie",
        servingQuantity: 1,
        servingUnitName: "cup",
        macros: { calories: 180, proteinGrams: 8, carbohydrateGrams: 24, fatGrams: 4 },
      }),
    });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { food: { sourceType: string; name: string } };
    expect(body.food.sourceType).toBe("user_private");
    expect(body.food.name).toBe("My smoothie");
  });

  test("private foods do not appear in public search for another user", async () => {
    const isolatedStore = createMemoryFoodStore();
    const isolatedApp = createApp({ auth, profileStore, foodStore: isolatedStore });

    const headersA = await authHeaders(isolatedApp, "owner@example.com");
    await isolatedApp.request("/v1/foods/private", {
      method: "POST",
      headers: { ...headersA, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Secret protein bar",
        servingQuantity: 1,
        macros: { calories: 200, proteinGrams: 20, carbohydrateGrams: 10, fatGrams: 8 },
      }),
    });

    const search = await isolatedApp.request("/v1/foods/search?q=secret");
    const body = (await search.json()) as { results: Array<{ name: string }> };
    expect(body.results.some((item) => item.name === "Secret protein bar")).toBe(false);
  });
});
