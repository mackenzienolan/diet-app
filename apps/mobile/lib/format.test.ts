import { describe, expect, test } from "bun:test";
import { formatScreenTitle } from "./format";

describe("@diet-app/mobile", () => {
  test("formats screen titles", () => {
    expect(formatScreenTitle("Diary")).toBe("Diet App · Diary");
  });
});
