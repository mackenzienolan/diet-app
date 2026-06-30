import { describe, expect, test } from "bun:test";
import {
  API_CLIENT_VERSION,
  createApiClient,
  normalizeApiError,
  sanitizeForLogging,
} from "./index";

describe("@diet-app/api-client", () => {
  test("exports version", () => {
    expect(API_CLIENT_VERSION).toBe("0.1.0");
  });

  test("attaches bearer token to authenticated requests", async () => {
    const seen: string[] = [];
    const client = createApiClient({
      baseUrl: "http://localhost:3001",
      getToken: () => "secret-token-value",
      fetch: async (_input, init) => {
        const authHeader =
          init?.headers && "Authorization" in init.headers
            ? String(init.headers.Authorization)
            : "";
        seen.push(authHeader);
        return new Response(JSON.stringify({ user: { id: "1", email: "a@b.com", displayName: "A" }, session: { id: "s", expiresAt: "2026-01-01" }, goalProfile: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    });

    await client.getMe();
    expect(seen[0]).toBe("Bearer secret-token-value");
  });

  test("normalizes validation errors without leaking secrets", () => {
    const error = normalizeApiError(422, {
      errors: [{ code: "unsafe_target_calories", message: "Target is too low." }],
    });
    expect(error.code).toBe("validation_failed");
    expect(error.message).toContain("too low");
    expect(JSON.stringify(error)).not.toContain("password");
  });

  test("sanitizeForLogging redacts sensitive fields", () => {
    const sanitized = sanitizeForLogging({
      email: "user@example.com",
      password: "hunter2",
      token: "abc123",
    });
    expect(sanitized.email).toBe("user@example.com");
    expect(sanitized.password).toBe("[redacted]");
    expect(sanitized.token).toBe("[redacted]");
  });

  test("signIn stores token via setToken callback", async () => {
    const stored = { value: "" };
    const client = createApiClient({
      baseUrl: "http://localhost:3001",
      setToken: (token) => {
        if (token) {
          stored.value = token;
        }
      },
      fetch: async () =>
        new Response(
          JSON.stringify({
            token: "signed-in-token",
            user: { id: "1", email: "a@b.com", name: "A" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    });

    await client.signIn({ email: "a@b.com", password: "securepass123" });
    expect(stored.value).toBe("signed-in-token");
  });
});
