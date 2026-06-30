import { Hono } from "hono";
import type { AuthInstance } from "../auth/create-auth";
import type { ProfileStore } from "./store";

export type ProfileRouteDeps = {
  auth: AuthInstance;
  profileStore: ProfileStore;
};

export function createProfileRoutes(deps: ProfileRouteDeps) {
  return new Hono()
    .get("/v1/me", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });
      const goalProfile = await deps.profileStore.getGoalProfile(user.id);

      return c.json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
        },
        session: {
          id: session.session.id,
          expiresAt: session.session.expiresAt,
        },
        goalProfile,
      });
    })
    .put("/v1/profile/goal", async (c) => {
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
      const result = await deps.profileStore.saveGoalProfile(user.id, body);
      if (!result.ok) {
        return c.json(
          {
            error: "Goal validation failed",
            errors: result.errors,
            warnings: result.warnings,
          },
          result.status,
        );
      }

      return c.json({ goalProfile: result.profile });
    });
}
