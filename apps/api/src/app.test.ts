import { describe, expect, test } from "bun:test";
import app from "./app";

describe("@diet-app/api", () => {
  test("GET /health returns ok", async () => {
    const response = await app.request("/health");
    expect(response.status).toBe(200);
    const body = (await response.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });

  test("GET /v1/health returns v1", async () => {
    const response = await app.request("/v1/health");
    expect(response.status).toBe(200);
    const body = (await response.json()) as { version: string };
    expect(body.version).toBe("v1");
  });
});
