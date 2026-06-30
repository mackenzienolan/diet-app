import { describe, expect, test } from "bun:test";
import {
  normalizeBarcode,
  normalizeSearchName,
  foodSearchQuerySchema,
  SEARCH_MAX_LIMIT,
} from "./search";

describe("food search helpers", () => {
  test("normalizeSearchName lowercases and strips punctuation", () => {
    expect(normalizeSearchName("Apple, Raw", "USDA")).toBe("apple raw usda");
  });

  test("normalizeBarcode pads UPC-A to GTIN-13", () => {
    expect(normalizeBarcode("012345678905")).toBe("0012345678905");
  });

  test("normalizeBarcode rejects too short", () => {
    expect(normalizeBarcode("123")).toBeNull();
  });

  test("foodSearchQuerySchema caps limit", () => {
    const parsed = foodSearchQuerySchema.safeParse({ q: "apple", limit: SEARCH_MAX_LIMIT + 1 });
    expect(parsed.success).toBe(false);
  });

  test("foodSearchQuerySchema rejects short query", () => {
    const parsed = foodSearchQuerySchema.safeParse({ q: "a" });
    expect(parsed.success).toBe(false);
  });
});
