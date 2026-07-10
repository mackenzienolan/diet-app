import { cors } from "hono/cors";
import { Hono } from "hono";
import { createAuth, createTestAuth, type AuthInstance } from "./auth/create-auth";
import { createFoodRoutes } from "./foods/routes";
import { createFoodStoreFromEnv, createMemoryFoodStore, type FoodStore } from "./foods/store";
import { createProfileRoutes } from "./profile/routes";
import { createSyncRoutes } from "./sync/routes";
import {
  createMemorySyncStore,
  createSyncStoreFromEnv,
  type SyncStore,
} from "./sync/store";
import {
  createDrizzleProfileStore,
  createMemoryProfileStore,
  createProfileStoreFromEnv,
  type ProfileStore,
} from "./profile/store";
import { createAiScanRoutes } from "./ai-scans/routes";
import { createAiScanStoreFromEnv, createMemoryAiScanStore, type AiScanStore } from "./ai-scans/store";
import { createFeatureFlagRoutes } from "./feature-flags/routes";
import type { MealPhotoProvider } from "@diet-app/service-ai";
import { createDb } from "@diet-app/db";

export type AppDeps = {
  auth: AuthInstance;
  profileStore: ProfileStore;
  foodStore: FoodStore;
  syncStore: SyncStore;
  aiScanStore?: AiScanStore;
  aiScanProvider?: MealPhotoProvider;
  aiScanProcessInline?: boolean;
};

export function createApp(deps?: Partial<AppDeps>) {
  const auth =
    deps?.auth ??
    createAuth({
      secret: process.env.BETTER_AUTH_SECRET ?? "dev-secret-minimum-32-characters-long",
      baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3001",
      database: process.env.DATABASE_URL ? createDb(process.env.DATABASE_URL) : undefined,
      memoryDB: process.env.DATABASE_URL
        ? undefined
        : { user: [], session: [], account: [], verification: [] },
      onUserCreated: async (user) => {
        const store = deps?.profileStore ?? createProfileStoreFromEnv();
        await store.ensureUserForAuth(user);
      },
    });

  const profileStore =
    deps?.profileStore ??
    (process.env.DATABASE_URL
      ? createDrizzleProfileStore(createDb(process.env.DATABASE_URL))
      : createMemoryProfileStore());

  const foodStore = deps?.foodStore ?? createFoodStoreFromEnv();
  const syncStore = deps?.syncStore ?? createSyncStoreFromEnv();
  const aiScanStore = deps?.aiScanStore ?? createAiScanStoreFromEnv();

  const app = new Hono();

  app.use(
    "/api/auth/*",
    cors({
      origin: (origin) => origin ?? "*",
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["POST", "GET", "OPTIONS"],
      exposeHeaders: ["Content-Length", "set-auth-token"],
      maxAge: 600,
      credentials: true,
    }),
  );

  app.on(["POST", "GET", "OPTIONS"], "/api/auth/*", (c) => auth.handler(c.req.raw));

  app.route("/", createProfileRoutes({ auth, profileStore }));
  app.route("/", createFoodRoutes({ auth, profileStore, foodStore }));
  app.route("/", createSyncRoutes({ auth, profileStore, syncStore }));
  app.route(
    "/",
    createAiScanRoutes({
      auth,
      profileStore,
      aiScanStore,
      foodStore,
      provider: deps?.aiScanProvider,
      processInline: deps?.aiScanProcessInline,
    }),
  );
  app.route("/", createFeatureFlagRoutes({ auth }));

  return app
    .get("/health", (c) => c.json({ ok: true, service: "api" }))
    .get("/v1/health", (c) => c.json({ ok: true, service: "api", version: "v1" }));
}

export const app = createApp();
export type ApiRoutes = typeof app;

export { createTestAuth, createMemoryProfileStore, createMemoryFoodStore, createMemorySyncStore, createMemoryAiScanStore };

export default app;
