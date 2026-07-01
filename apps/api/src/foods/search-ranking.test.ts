import { describe, expect, test } from "bun:test";
import { rankSearchResults } from "./search-ranking";
import type { FoodSearchResult } from "./types";

describe("search ranking", () => {
  const base: FoodSearchResult = {
    id: "1",
    name: "Apple, raw",
    sourceType: "usda",
    confidence: "high",
    verificationLevel: "public_database",
    sourceLabel: "USDA",
    sourceHelpText: "",
    servingSummary: "100 grams",
    macros: { calories: 52, proteinGrams: 0.3, carbohydrateGrams: 14, fatGrams: 0.2 },
  };

  test("prefers exact name match over fuzzy", () => {
    const fuzzy: FoodSearchResult = { ...base, id: "2", name: "Appl, raw" };
    const ranked = rankSearchResults("apple raw", [fuzzy, base]);
    expect(ranked[0]?.id).toBe("1");
  });

  test("prefers USDA over Open Food Facts", () => {
    const off: FoodSearchResult = {
      ...base,
      id: "3",
      name: "Apple snack",
      sourceType: "open_food_facts",
      sourceLabel: "Open Food Facts",
    };
    const usda: FoodSearchResult = { ...base, id: "4", name: "Apple snack" };
    const ranked = rankSearchResults("apple snack", [off, usda]);
    expect(ranked[0]?.sourceType).toBe("usda");
  });
});
