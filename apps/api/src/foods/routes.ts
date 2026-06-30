import { Hono } from "hono";
import {
  foodSearchQuerySchema,
  normalizeBarcode,
  SEARCH_MAX_LIMIT,
} from "@diet-app/domain";
import { lookupOffProduct, type OffProductPayload } from "@diet-app/service-food-imports";
import type { AuthInstance } from "../auth/create-auth";
import type { ProfileStore } from "../profile/store";
import { createRateLimiter } from "./rate-limit";
import type { FoodStore } from "./types";

export type FoodRouteDeps = {
  auth: AuthInstance;
  profileStore: ProfileStore;
  foodStore: FoodStore;
  offLookupEnabled?: boolean;
  offFixtureLoader?: (barcode: string) => Promise<OffProductPayload | null>;
};

export function createFoodRoutes(deps: FoodRouteDeps) {
  const externalLookupLimiter = createRateLimiter();

  return new Hono()
    .get("/v1/foods/search", async (c) => {
      const parsed = foodSearchQuerySchema.safeParse({
        q: c.req.query("q") ?? "",
        limit: c.req.query("limit") ?? undefined,
      });

      if (!parsed.success) {
        return c.json(
          {
            error: "Invalid search query",
            details: parsed.error.issues.map((issue) => ({
              code: issue.code,
              message: issue.message,
            })),
          },
          400,
        );
      }

      const { q, limit } = parsed.data;
      const results = await deps.foodStore.searchPublicFoods(q, limit);
      return c.json({ query: q, limit, results });
    })
    .get("/v1/foods/barcode/:barcode", async (c) => {
      const rawBarcode = c.req.param("barcode");
      const barcode = normalizeBarcode(rawBarcode);
      if (!barcode) {
        return c.json({ status: "invalid_barcode" }, 400);
      }

      const local = await deps.foodStore.findPublicFoodByBarcode(barcode);
      if (local) {
        return c.json({ status: "found", food: local, cached: true });
      }

      const offEnabled = deps.offLookupEnabled ?? process.env.OFF_LOOKUP_ENABLED !== "false";
      if (!offEnabled) {
        return c.json({ status: "not_found", barcode, canCreatePrivate: true }, 404);
      }

      const clientKey = c.req.header("x-forwarded-for") ?? c.req.header("x-real-ip") ?? "anonymous";
      if (!externalLookupLimiter.allow(clientKey)) {
        return c.json({ error: "Barcode lookup rate limit exceeded" }, 429);
      }

      const lookup = await lookupOffProduct(barcode, {
        fixtureLoader: deps.offFixtureLoader,
      });

      if (!lookup.ok) {
        if (lookup.reason === "invalid_barcode") {
          return c.json({ status: "invalid_barcode" }, 400);
        }
        return c.json({ status: "not_found", barcode, canCreatePrivate: true }, 404);
      }

      const food = await deps.foodStore.upsertPublicFoodFromImport(lookup.record);
      return c.json({ status: "found", food, cached: false });
    })
    .post("/v1/foods/private", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      const body = await c.req.json();
      try {
        const food = await deps.foodStore.createPrivateFood(user.id, body);
        return c.json({ food }, 201);
      } catch (error) {
        return c.json(
          {
            error: "Validation failed",
            message: error instanceof Error ? error.message : "Invalid input",
          },
          422,
        );
      }
    })
    .get("/v1/foods/limits", (c) =>
      c.json({
        searchMaxLimit: SEARCH_MAX_LIMIT,
      }),
    );
}
