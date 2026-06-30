import type { ConfidenceLabel, FoodSourceType } from "@diet-app/domain";
import type { CreatePrivateFoodInput } from "@diet-app/domain";
import type { ImportableFoodRecord } from "@diet-app/service-food-imports";

export type FoodSearchResult = {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  sourceType: FoodSourceType;
  confidence: ConfidenceLabel;
  verificationLevel: string;
  sourceLabel: string;
  sourceHelpText: string;
  servingSummary: string;
  macros: {
    calories: number;
    proteinGrams: number;
    carbohydrateGrams: number;
    fatGrams: number;
  };
};

export type BarcodeLookupResult =
  | { status: "found"; food: FoodSearchResult; cached: boolean }
  | { status: "not_found"; barcode: string; canCreatePrivate: true }
  | { status: "invalid_barcode" };

export type FoodStore = {
  searchPublicFoods: (query: string, limit: number) => Promise<FoodSearchResult[]>;
  findPublicFoodByBarcode: (barcode: string) => Promise<FoodSearchResult | null>;
  upsertPublicFoodFromImport: (record: ImportableFoodRecord) => Promise<FoodSearchResult>;
  createPrivateFood: (userId: string, input: CreatePrivateFoodInput) => Promise<FoodSearchResult>;
  seedPublicFood?: (record: ImportableFoodRecord) => Promise<FoodSearchResult>;
};

export const BARCODE_LOOKUP_RATE_LIMIT = {
  maxRequests: 30,
  windowMs: 60_000,
};
