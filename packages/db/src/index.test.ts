import { describe, expect, test } from "bun:test";
import { MIGRATION_ADVISORY_LOCK_ID } from "./migration-lock";
import { users } from "./schema";

describe("@diet-app/db", () => {
  test("defines users table", () => {
    expect(users.email.name).toBe("email");
  });

  test("uses stable advisory lock id", () => {
    expect(MIGRATION_ADVISORY_LOCK_ID).toBeGreaterThan(0);
  });
});
