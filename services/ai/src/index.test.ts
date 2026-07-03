import { describe, expect, test } from "bun:test";
import {
  createFailingMockProvider,
  createInvalidMockProvider,
  createMockMealPhotoProvider,
  EVALUATION_FIXTURES,
  parseProviderJson,
  validateScanSanity,
} from "./index";

describe("@diet-app/service-ai mock provider", () => {
  test("runs without network access", async () => {
    const provider = createMockMealPhotoProvider();
    const output = await provider.analyzeMealPhoto({
      imageUrl: "https://blob.test/ai-scans/user/scan-1",
      userId: "550e8400-e29b-41d4-a716-446655440000",
    });
    expect(output.result.items.length).toBeGreaterThan(0);
    expect(provider.providerName).toBe("mock");
    const cost = provider.estimateCost(
      { imageUrl: "https://blob.test/x", userId: "550e8400-e29b-41d4-a716-446655440000" },
      output,
    );
    expect(cost.estimatedCostUsd).toBe(0);
  });

  test("evaluation fixtures parse and pass sanity checks", () => {
    for (const fixture of EVALUATION_FIXTURES) {
      const parsed = parseProviderJson(fixture.raw);
      const sanity = validateScanSanity(fixture.raw);
      expect(parsed.items.length).toBeGreaterThan(0);
      expect(sanity.ok).toBe(true);
    }
  });
});

describe("@diet-app/service-ai validation", () => {
  test("rejects invalid JSON shape", () => {
    const result = validateScanSanity({ items: "nope" });
    expect(result.ok).toBe(false);
  });

  test("rejects missing confidence", () => {
    const result = validateScanSanity({
      items: [
        {
          name: "Toast",
          estimatedQuantity: 1,
          estimatedServingUnit: "slice",
          estimatedMacros: {
            calories: 80,
            proteinGrams: 3,
            carbohydrateGrams: 14,
            fatGrams: 1,
          },
        },
      ],
    });
    expect(result.ok).toBe(false);
  });

  test("rejects negative calories", () => {
    const result = validateScanSanity({
      items: [
        {
          name: "Toast",
          estimatedQuantity: 1,
          estimatedServingUnit: "slice",
          estimatedMacros: {
            calories: -5,
            proteinGrams: 3,
            carbohydrateGrams: 14,
            fatGrams: 1,
          },
          confidence: "high",
        },
      ],
    });
    expect(result.ok).toBe(false);
  });

  test("warns on inconsistent macro calories", () => {
    const result = validateScanSanity({
      items: [
        {
          name: "Toast",
          estimatedQuantity: 1,
          estimatedServingUnit: "slice",
          estimatedMacros: {
            calories: 500,
            proteinGrams: 3,
            carbohydrateGrams: 14,
            fatGrams: 1,
          },
          confidence: "high",
        },
      ],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings.length).toBeGreaterThan(0);
    }
  });
});

describe("@diet-app/service-ai provider failures", () => {
  test("provider failure surfaces error", async () => {
    const provider = createFailingMockProvider();
    await expect(
      provider.analyzeMealPhoto({
        imageUrl: "https://blob.test/x",
        userId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    ).rejects.toThrow("Provider unavailable");
  });

  test("invalid provider output fails validation", async () => {
    const provider = createInvalidMockProvider();
    const output = await provider.analyzeMealPhoto({
      imageUrl: "https://blob.test/x",
      userId: "550e8400-e29b-41d4-a716-446655440000",
    });
    const sanity = validateScanSanity(output.result);
    expect(sanity.ok).toBe(false);
  });
});
