import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("public pricing reachability", () => {
  test("welcome screen links to pricing without auth", () => {
    const welcome = readFileSync(
      join(import.meta.dir, "../app/(public)/welcome.tsx"),
      "utf8",
    );
    expect(welcome).toContain("/(public)/pricing");
    expect(welcome).toContain("WELCOME_COPY");
    expect(welcome).not.toContain("/(onboarding)");
  });

  test("pricing screen shows free tier limits before signup", () => {
    const pricing = readFileSync(
      join(import.meta.dir, "../app/(public)/pricing.tsx"),
      "utf8",
    );
    expect(pricing).toContain("PRICING_COPY");
    expect(pricing).toContain("freeTier.features");
    expect(pricing).toContain("betaNotice");
    expect(pricing).toContain("/(auth)/sign-up");
  });
});
