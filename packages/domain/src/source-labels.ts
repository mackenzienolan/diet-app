import type { FoodSourceType } from "./food-trust";
import { foodSourceTypeSchema } from "./food-trust";

export type SourceLabel = {
  sourceType: FoodSourceType;
  displayLabel: string;
  helpText: string;
  trustRanking: number;
  searchable: boolean;
};

export const FOOD_SOURCE_LABELS: Record<FoodSourceType, SourceLabel> = {
  usda: {
    sourceType: "usda",
    displayLabel: "USDA",
    helpText: "Nutrition data from the USDA FoodData Central public database.",
    trustRanking: 1,
    searchable: true,
  },
  open_food_facts: {
    sourceType: "open_food_facts",
    displayLabel: "Open Food Facts",
    helpText: "Crowdsourced product data from Open Food Facts, often via barcode scan.",
    trustRanking: 2,
    searchable: true,
  },
  user_private: {
    sourceType: "user_private",
    displayLabel: "User private",
    helpText: "A custom food visible only to you — not shared publicly.",
    trustRanking: 3,
    searchable: false,
  },
  ai_estimate: {
    sourceType: "ai_estimate",
    displayLabel: "AI estimate",
    helpText: "Nutrition estimated from a photo or description — verify before trusting.",
    trustRanking: 4,
    searchable: false,
  },
  manual_quick_add: {
    sourceType: "manual_quick_add",
    displayLabel: "Manual quick add",
    helpText: "Calories or macros entered manually without a linked food record.",
    trustRanking: 5,
    searchable: false,
  },
};

export const ALL_FOOD_SOURCE_TYPES = foodSourceTypeSchema.options;

export function getSourceLabel(sourceType: FoodSourceType): SourceLabel {
  return FOOD_SOURCE_LABELS[sourceType];
}

/** User-facing attribution required wherever imported public food data is shown. */
export const FOOD_SOURCE_ATTRIBUTION_LINES = [
  "USDA FoodData Central — public domain U.S. government data.",
  "Open Food Facts — ODbL crowdsourced product database.",
] as const;
