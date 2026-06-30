import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("settings account foundation", () => {
  test("renders account, pricing, export, delete, and sign-out entries", () => {
    const settings = readFileSync(join(import.meta.dir, "../app/(app)/settings.tsx"), "utf8");
    expect(settings).toContain("Account");
    expect(settings).toContain("Subscription and pricing");
    expect(settings).toContain("Export data");
    expect(settings).toContain("Delete account");
    expect(settings).toContain("Sign out");
    expect(settings).toContain("Privacy:");
  });
});
