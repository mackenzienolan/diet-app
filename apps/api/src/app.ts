import { Hono } from "hono";

export const app = new Hono()
  .get("/health", (c) => c.json({ ok: true, service: "api" }))
  .get("/v1/health", (c) => c.json({ ok: true, service: "api", version: "v1" }));

export type ApiRoutes = typeof app;

export default app;
