import type { AiScanCostMetadata, AiScanResult } from "@diet-app/domain";
import type { MealPhotoAnalysisInput, MealPhotoProvider, MealPhotoProviderOutput } from "../validation";
import { parseProviderJson } from "../validation";
import { FIXTURE_SALAD, FIXTURE_UNKNOWN } from "../fixtures/meal-fixtures";

function hashSeed(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export const MOCK_PROVIDER_NAME = "mock";
export const MOCK_MODEL_NAME = "mock-vision-v1";

export function createMockMealPhotoProvider(): MealPhotoProvider {
  return {
    providerName: MOCK_PROVIDER_NAME,
    modelName: MOCK_MODEL_NAME,

    async analyzeMealPhoto(input: MealPhotoAnalysisInput): Promise<MealPhotoProviderOutput> {
      const seed = hashSeed(`${input.userId}:${input.imageUrl}`);
      const fixture = seed % 5 === 0 ? FIXTURE_UNKNOWN : FIXTURE_SALAD;
      const result = parseProviderJson(fixture.raw);
      return {
        result,
        usage: {
          inputTokens: 120,
          outputTokens: 180,
          imageUnits: 1,
        },
      };
    },

    estimateCost(): AiScanCostMetadata {
      return {
        provider: MOCK_PROVIDER_NAME,
        model: MOCK_MODEL_NAME,
        inputTokens: 120,
        outputTokens: 180,
        imageUnits: 1,
        estimatedCostUsd: 0,
      };
    },
  };
}

export function createFailingMockProvider(message = "Provider unavailable"): MealPhotoProvider {
  const base = createMockMealPhotoProvider();
  return {
    ...base,
    async analyzeMealPhoto() {
      throw new Error(message);
    },
  };
}

export function createInvalidMockProvider(): MealPhotoProvider {
  const base = createMockMealPhotoProvider();
  return {
    ...base,
    async analyzeMealPhoto() {
      return {
        result: { items: [], warnings: [] } as unknown as AiScanResult,
        usage: {},
      };
    },
  };
}
