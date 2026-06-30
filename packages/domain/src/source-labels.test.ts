import { describe, expect, test } from "bun:test";
import { ALL_FOOD_SOURCE_TYPES, FOOD_SOURCE_LABELS } from "./source-labels";

describe("food source labels", () => {
  test.each(ALL_FOOD_SOURCE_TYPES)("has display label for %s", (sourceType) => {
    const label = FOOD_SOURCE_LABELS[sourceType];
    expect(label.displayLabel.length).toBeGreaterThan(0);
    expect(label.helpText.length).toBeGreaterThan(0);
    expect(label.trustRanking).toBeGreaterThan(0);
    expect(typeof label.searchable).toBe("boolean");
  });
});
