import { describe, expect, test } from "bun:test";
import { DOMAIN_VERSION, placeholderUserSchema } from "./index";

describe("@diet-app/domain", () => {
  test("validates placeholder user schema", () => {
    const parsed = placeholderUserSchema.parse({
      id: "550e8400-e29b-41d4-a716-446655440000",
      email: "user@example.com",
    });
    expect(parsed.email).toBe("user@example.com");
  });

  test("exports version", () => {
    expect(DOMAIN_VERSION).toBe("0.1.0");
  });
});
