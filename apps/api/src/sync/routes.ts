import { Hono } from "hono";
import {
  pullChangesRequestSchema,
  pullChangesResponseSchema,
  pushChangesRequestSchema,
  pushChangesResponseSchema,
} from "@diet-app/sync";
import type { AuthInstance } from "../auth/create-auth";
import type { ProfileStore } from "../profile/store";
import type { SyncStore } from "./store";

export type SyncRouteDeps = {
  auth: AuthInstance;
  profileStore: ProfileStore;
  syncStore: SyncStore;
};

export function createSyncRoutes(deps: SyncRouteDeps) {
  return new Hono()
    .post("/v1/sync/push", async (c) => {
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
      const parsed = pushChangesRequestSchema.safeParse(body);
      if (!parsed.success) {
        return c.json({ error: "Validation failed", errors: parsed.error.issues }, 422);
      }

      const foodLogMutations = parsed.data.mutations.filter(
        (mutation) => mutation.entityName === "food_log_entry",
      );
      const result = await deps.syncStore.pushFoodLogMutations(user.id, foodLogMutations);

      const response = pushChangesResponseSchema.parse({
        accepted: result.accepted,
        conflicts: result.conflicts,
        serverTime: new Date().toISOString(),
      });

      return c.json(response);
    })
    .get("/v1/sync/pull", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      const since = c.req.query("since") ?? null;
      const limit = c.req.query("limit") ? Number(c.req.query("limit")) : 100;
      const parsed = pullChangesRequestSchema.safeParse({
        deviceId: c.req.query("deviceId") ?? "00000000-0000-4000-8000-000000000001",
        since: since === "" ? null : since,
        limit,
      });
      if (!parsed.success) {
        return c.json({ error: "Validation failed", errors: parsed.error.issues }, 422);
      }

      const pulled = await deps.syncStore.pullFoodLogChanges(
        user.id,
        parsed.data.since,
        parsed.data.limit,
      );

      const response = pullChangesResponseSchema.parse(pulled);
      return c.json(response);
    });
}
