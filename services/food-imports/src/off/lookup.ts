import { normalizeBarcode } from "@diet-app/domain";
import { foodServingUnitId } from "@diet-app/domain";
import type { ImportableFoodRecord } from "../types";
import { roundMacro } from "../utils";

export type OffProductPayload = {
  code?: string;
  product?: {
    code?: string;
    product_name?: string;
    brands?: string;
    serving_size?: string;
    serving_quantity?: number;
    nutriments?: Record<string, number | undefined>;
    url?: string;
  };
  status?: number;
};

export function mapOffProduct(payload: OffProductPayload): ImportableFoodRecord | null {
  if (payload.status !== 1 || !payload.product?.product_name) {
    return null;
  }

  const product = payload.product;
  const productName = product.product_name;
  if (!productName) {
    return null;
  }

  const barcode = normalizeBarcode(String(product.code ?? payload.code ?? ""));
  if (!barcode) {
    return null;
  }

  const nutriments = product.nutriments ?? {};
  const hasServingNutrition =
    nutriments["energy-kcal_serving"] !== undefined ||
    nutriments.proteins_serving !== undefined;
  const servingQuantity = hasServingNutrition
    ? product.serving_quantity && product.serving_quantity > 0
      ? product.serving_quantity
      : 1
    : 100;

  const macros = hasServingNutrition
    ? {
        calories: roundMacro(nutriments["energy-kcal_serving"] ?? 0),
        proteinGrams: roundMacro(nutriments.proteins_serving ?? 0),
        carbohydrateGrams: roundMacro(nutriments.carbohydrates_serving ?? 0),
        fatGrams: roundMacro(nutriments.fat_serving ?? 0),
      }
    : {
        calories: roundMacro(nutriments["energy-kcal_100g"] ?? 0),
        proteinGrams: roundMacro(nutriments.proteins_100g ?? 0),
        carbohydrateGrams: roundMacro(nutriments.carbohydrates_100g ?? 0),
        fatGrams: roundMacro(nutriments.fat_100g ?? 0),
      };

  const hasAnyMacro =
    macros.calories > 0 ||
    macros.proteinGrams > 0 ||
    macros.carbohydrateGrams > 0 ||
    macros.fatGrams > 0;

  const servingUnitId = foodServingUnitId(crypto.randomUUID());

  return {
    name: productName,
    brand: product.brands?.split(",")[0]?.trim(),
    barcode,
    sourceType: "open_food_facts",
    sourceExternalId: barcode,
    sourceUrl: product.url,
    confidence: hasAnyMacro ? "medium" : "low",
    verificationLevel: "barcode_public",
    searchable: true,
    defaultNutrition: {
      servingQuantity,
      servingUnit: {
        id: servingUnitId,
        name: hasServingNutrition ? "serving" : "grams",
        gramsMultiplier: hasServingNutrition ? undefined : 1,
        householdMeasure: product.serving_size,
      },
      macros,
    },
  };
}

export type OffLookupResult =
  | { ok: true; record: ImportableFoodRecord }
  | { ok: false; reason: "not_found" | "invalid_barcode" | "malformed" };

export async function lookupOffProduct(
  barcodeInput: string,
  options?: {
    fetch?: typeof fetch;
    fixtureLoader?: (barcode: string) => Promise<OffProductPayload | null>;
  },
): Promise<OffLookupResult> {
  const barcode = normalizeBarcode(barcodeInput);
  if (!barcode) {
    return { ok: false, reason: "invalid_barcode" };
  }

  let payload: OffProductPayload | null = null;

  if (options?.fixtureLoader) {
    payload = await options.fixtureLoader(barcode);
  } else {
    const fetchImpl = options?.fetch ?? fetch;
    const response = await fetchImpl(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
    );
    if (response.status === 404) {
      return { ok: false, reason: "not_found" };
    }
    if (!response.ok) {
      return { ok: false, reason: "malformed" };
    }
    payload = (await response.json()) as OffProductPayload;
  }

  if (!payload) {
    return { ok: false, reason: "not_found" };
  }

  const record = mapOffProduct(payload);
  if (!record) {
    return { ok: false, reason: payload.status === 0 ? "not_found" : "malformed" };
  }

  return { ok: true, record };
}
