import { describe, expect, test } from "bun:test";
import { API_CLIENT_VERSION, createApiClient } from "./index";

describe("@diet-app/api-client", () => {
  test("creates client factory", () => {
    const client = createApiClient("http://localhost:3001");
    expect(client).toBeDefined();
  });

  test("exports version", () => {
    expect(API_CLIENT_VERSION).toBe("0.0.0");
  });
});
