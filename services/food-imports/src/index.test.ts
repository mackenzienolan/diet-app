import { describe, expect, test } from "bun:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mapUsdaRecord } from "./usda/mapper";
import { mapOffProduct, lookupOffProduct } from "./off/lookup";
import { importUsdaFixture, runImportBatch } from "./importer";
import type { FoodUpsertStore, ImportBatchWriter, ImportableFoodRecord } from "./types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const offFixturePath = path.resolve(__dirname, "../fixtures/off-product-sample.json");

describe("@diet-app/service-food-imports USDA", () => {
  test("maps USDA record with nutrition", () => {
    const record = mapUsdaRecord({
      fdcId: 123,
      description: "Apple",
      foodNutrients: [
        { nutrientId: 1008, value: 52 },
        { nutrientId: 1003, value: 0.26 },
        { nutrientId: 1005, value: 13.81 },
        { nutrientId: 1004, value: 0.17 },
      ],
      servingSize: 100,
      servingSizeUnit: "g",
    });
    expect(record.name).toBe("Apple");
    expect(record.sourceType).toBe("usda");
    expect(record.sourceExternalId).toBe("123");
    expect(record.defaultNutrition.macros.calories).toBe(52);
  });

  test("imports USDA fixture with batch counts", async () => {
    const upserts: ImportableFoodRecord[] = [];
    const store: FoodUpsertStore = {
      findBySourceExternalId: async () => null,
      upsertPublicFood: async (record) => {
        upserts.push(record);
        return "inserted";
      },
    };
    const batchWriter: ImportBatchWriter = {
      startBatch: async () => "batch-1",
      completeBatch: async () => {},
    };

    const fixturePath = path.resolve(__dirname, "../fixtures/usda-sample.json");
    const result = await importUsdaFixture(fixturePath, store, batchWriter, (raw) =>
      mapUsdaRecord(raw as Parameters<typeof mapUsdaRecord>[0]),
    );

    expect(result.inserted).toBe(2);
    expect(result.updated).toBe(0);
    expect(upserts).toHaveLength(2);
  });
});

describe("@diet-app/service-food-imports Open Food Facts", () => {
  test("maps valid OFF product", async () => {
    const payload = JSON.parse(await Bun.file(offFixturePath).text());
    const record = mapOffProduct(payload);
    expect(record?.name).toBe("Nutella");
    expect(record?.sourceType).toBe("open_food_facts");
    expect(record?.barcode).toBe("3017620422003");
    expect(record?.confidence).toBe("medium");
  });

  test("handles missing nutrition with low confidence", () => {
    const record = mapOffProduct({
      status: 1,
      product: {
        code: "3017620422003",
        product_name: "Mystery snack",
        nutriments: {},
      },
    });
    expect(record?.confidence).toBe("low");
  });

  test("handles missing serving with per-100g fallback", () => {
    const record = mapOffProduct({
      status: 1,
      product: {
        code: "3017620422003",
        product_name: "Rice cakes",
        nutriments: {
          "energy-kcal_100g": 387,
          proteins_100g: 8,
          carbohydrates_100g: 81,
          fat_100g: 2.8,
        },
      },
    });
    expect(record?.defaultNutrition.servingUnit.name).toBe("grams");
    expect(record?.defaultNutrition.servingQuantity).toBe(100);
  });

  test("lookup rejects malformed barcode", async () => {
    const result = await lookupOffProduct("abc");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("invalid_barcode");
    }
  });

  test("lookup uses fixture loader", async () => {
    const payload = JSON.parse(await Bun.file(offFixturePath).text());
    const result = await lookupOffProduct("3017620422003", {
      fixtureLoader: async (barcode) => (barcode === "3017620422003" ? payload : null),
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.record.name).toBe("Nutella");
    }
  });

  test("lookup returns not_found for missing product", async () => {
    const result = await lookupOffProduct("3017620422003", {
      fixtureLoader: async () => ({ status: 0 }),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("not_found");
    }
  });
});

describe("runImportBatch", () => {
  test("skips invalid records", async () => {
    const store: FoodUpsertStore = {
      findBySourceExternalId: async () => null,
      upsertPublicFood: async () => "skipped",
    };
    const batchWriter: ImportBatchWriter = {
      startBatch: async () => "batch-2",
      completeBatch: async () => {},
    };

    const result = await runImportBatch(
      [
        mapUsdaRecord({
          fdcId: 1,
          description: "Valid",
          foodNutrients: [{ nutrientId: 1008, value: 10 }],
        }),
      ],
      store,
      batchWriter,
      "usda",
    );

    expect(result.skipped).toBe(1);
  });
});
