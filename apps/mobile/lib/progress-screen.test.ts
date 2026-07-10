import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

describe("progress screen", () => {
  const source = readFileSync(
    join(import.meta.dir, "../app/(app)/progress.tsx"),
    "utf8",
  );

  test("renders weekly summary cards and neutral empty copy", () => {
    expect(source).toContain("Your weekly average");
    expect(source).toContain("Protein consistency");
    expect(source).toContain("Logged days");
    expect(source).toContain("Weight trend");
    expect(source).toContain("No data yet. Log a meal to start seeing weekly patterns.");
    expect(source).toContain("WEEKLY_PROGRESS_VIEWED");
    expect(source).toContain("TRUST_SURVEY_ANSWERED");
  });

  test("supports gentle mode presentation and weight CRUD actions", () => {
    expect(source).toContain("gentleMode");
    expect(source).toContain("Protein focus");
    expect(source).toContain("createWeightCheckIn");
    expect(source).toContain("updateWeightCheckIn");
    expect(source).toContain("deleteWeightCheckIn");
  });
});
