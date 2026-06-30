import { hc } from "hono/client";
import { Hono } from "hono";

export const placeholderRoutes = new Hono()
  .get("/health", (c) => c.json({ ok: true }))
  .get("/v1/health", (c) => c.json({ ok: true, version: "v1" }));

export type ApiRoutes = typeof placeholderRoutes;

export const API_CLIENT_VERSION = "0.0.0";

export type ApiClient = ReturnType<typeof createApiClient>;

export function createApiClient(baseUrl: string) {
  return hc<ApiRoutes>(baseUrl);
}
