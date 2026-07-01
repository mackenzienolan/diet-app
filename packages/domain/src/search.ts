import { z } from "zod";

export const FOOD_DATA_ATTRIBUTION =
  "Nutrition data may come from USDA FoodData Central (public domain) and Open Food Facts (ODbL). Crowdsourced barcode data is community-maintained and may be incomplete.";

export const SEARCH_QUERY_MIN_LENGTH = 2;
export const SEARCH_DEFAULT_LIMIT = 20;
export const SEARCH_MAX_LIMIT = 50;

export const foodSearchQuerySchema = z.object({
  q: z.string().trim().min(SEARCH_QUERY_MIN_LENGTH).max(100),
  limit: z.coerce.number().int().min(1).max(SEARCH_MAX_LIMIT).default(SEARCH_DEFAULT_LIMIT),
});

export type FoodSearchQuery = z.infer<typeof foodSearchQuerySchema>;

export function normalizeSearchName(name: string, brand?: string | null): string {
  const parts = [name, brand].filter(Boolean).join(" ");
  return parts
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 14) {
    return null;
  }
  if (digits.length === 12) {
    return `0${digits}`;
  }
  return digits;
}

export const createPrivateFoodInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  brand: z.string().trim().max(200).optional(),
  barcode: z.string().trim().optional(),
  servingQuantity: z.number().positive(),
  servingUnitName: z.string().trim().min(1).max(100).default("serving"),
  gramsMultiplier: z.number().positive().optional(),
  macros: z.object({
    calories: z.number().nonnegative(),
    proteinGrams: z.number().nonnegative(),
    carbohydrateGrams: z.number().nonnegative(),
    fatGrams: z.number().nonnegative(),
  }),
});

export type CreatePrivateFoodInput = z.infer<typeof createPrivateFoodInputSchema>;
