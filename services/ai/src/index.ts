export type {
  MealPhotoAnalysisInput,
  MealPhotoProvider,
  MealPhotoProviderOutput,
  SanityCheckResult,
} from "./validation";
export {
  buildProviderResultSchema,
  draftItemsToDomain,
  mergeDraftWithMatches,
  parseProviderJson,
  validateScanSanity,
} from "./validation";

export {
  createMockMealPhotoProvider,
  createFailingMockProvider,
  createInvalidMockProvider,
  MOCK_MODEL_NAME,
  MOCK_PROVIDER_NAME,
} from "./providers/mock";
export { createOpenRouterMealPhotoProvider } from "./providers/openrouter";

export {
  AI_SCAN_BLOB_PREFIX,
  AI_SCAN_IMAGE_TTL_MS,
  computeImageExpiry,
  createMemoryBlobStore,
  createVercelBlobStore,
  validateBlobConfig,
  type BlobStore,
} from "./blob/storage";

export { EVALUATION_FIXTURES, FIXTURE_SALAD, FIXTURE_UNKNOWN } from "./fixtures/meal-fixtures";

import type { MealPhotoProvider } from "./validation";
import { createMockMealPhotoProvider } from "./providers/mock";
import { createOpenRouterMealPhotoProvider } from "./providers/openrouter";

export function createMealPhotoProviderFromEnv(): MealPhotoProvider {
  const provider = process.env.AI_SCAN_PROVIDER ?? "mock";
  if (provider === "openrouter") {
    return createOpenRouterMealPhotoProvider();
  }
  return createMockMealPhotoProvider();
}

/** @deprecated Use createMealPhotoProviderFromEnv().analyzeMealPhoto instead */
export async function runAiScan(input: { imageUrl: string; userId: string }) {
  const provider = createMealPhotoProviderFromEnv();
  const output = await provider.analyzeMealPhoto(input);
  return {
    items: output.result.items,
    model: provider.modelName,
    provider: provider.providerName,
    cost: provider.estimateCost(input, output),
  };
}
