import type { FoodSourceType } from "@diet-app/domain";
import type { FoodTrustMetadata } from "@diet-app/domain";
import type { NutritionPerServing } from "@diet-app/domain";

export type ImportableFoodRecord = {
  name: string;
  brand?: string;
  barcode?: string;
  sourceType: FoodSourceType;
  sourceExternalId: string;
  sourceUrl?: string;
  confidence: FoodTrustMetadata["confidence"];
  verificationLevel: FoodTrustMetadata["verificationLevel"];
  defaultNutrition: NutritionPerServing;
  searchable: boolean;
};

export type ImportBatchResult = {
  batchId: string;
  inserted: number;
  updated: number;
  skipped: number;
};

export type ImportBatchWriter = {
  startBatch: (sourceType: FoodSourceType) => Promise<string>;
  completeBatch: (
    batchId: string,
    result: { inserted: number; updated: number; skipped: number; errorMessage?: string },
  ) => Promise<void>;
};

export type FoodUpsertStore = {
  findBySourceExternalId: (
    sourceType: FoodSourceType,
    sourceExternalId: string,
  ) => Promise<{ id: string } | null>;
  upsertPublicFood: (record: ImportableFoodRecord) => Promise<"inserted" | "updated" | "skipped">;
};
