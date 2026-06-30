import { describe, expect, test } from "bun:test";
import { mapUsdaRecord } from "./index";

describe("@diet-app/service-food-imports", () => {
  test("maps USDA record", () => {
    const record = mapUsdaRecord({ fdcId: 123, description: "Apple" });
    expect(record.name).toBe("Apple");
    expect(record.source).toBe("usda");
  });
});
