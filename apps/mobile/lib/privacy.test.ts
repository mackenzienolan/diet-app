import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MOBILE_SRC = join(import.meta.dir, "..");

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      return collectSourceFiles(fullPath);
    }
    if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      return [fullPath];
    }
    return [];
  });
}

describe("mobile privacy baseline", () => {
  test("no console.log in mobile source except logger", () => {
    const files = collectSourceFiles(MOBILE_SRC).filter(
      (file) => !file.endsWith("logger.ts") && !file.endsWith(".test.ts"),
    );

    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content.includes("console.log")).toBe(false);
    }
  });
});
