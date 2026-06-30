import { foodServingUnitId } from "@diet-app/domain";
import type { ImportableFoodRecord } from "../types";
import { pickNutrient, roundMacro } from "../utils";

const ENERGY = 1008;
const PROTEIN = 1003;
const CARBS = 1005;
const FAT = 1004;

export type UsdaFixtureRecord = {
  fdcId: number;
  description: string;
  brandOwner?: string | null;
  foodNutrients?: Array<{ nutrientId?: number; value?: number }>;
  servingSize?: number;
  servingSizeUnit?: string;
};

export function mapUsdaRecord(raw: UsdaFixtureRecord): ImportableFoodRecord {
  const nutrients = raw.foodNutrients ?? [];
  const servingQuantity = raw.servingSize && raw.servingSize > 0 ? raw.servingSize : 100;
  const servingUnitName = raw.servingSizeUnit?.toLowerCase() === "g" ? "grams" : "serving";
  const servingUnitId = foodServingUnitId(crypto.randomUUID());

  return {
    name: raw.description,
    brand: raw.brandOwner ?? undefined,
    sourceType: "usda",
    sourceExternalId: String(raw.fdcId),
    sourceUrl: `https://fdc.nal.usda.gov/fdc-app.html#/food-details/${raw.fdcId}/nutrients`,
    confidence: "high",
    verificationLevel: "public_database",
    searchable: true,
    defaultNutrition: {
      servingQuantity,
      servingUnit: {
        id: servingUnitId,
        name: servingUnitName,
        gramsMultiplier: servingUnitName === "grams" ? 1 : undefined,
      },
      macros: {
        calories: roundMacro(pickNutrient(nutrients, ENERGY) ?? 0),
        proteinGrams: roundMacro(pickNutrient(nutrients, PROTEIN) ?? 0),
        carbohydrateGrams: roundMacro(pickNutrient(nutrients, CARBS) ?? 0),
        fatGrams: roundMacro(pickNutrient(nutrients, FAT) ?? 0),
      },
    },
  };
}

export function validateImportableFood(record: ImportableFoodRecord): boolean {
  return record.name.length > 0 && record.defaultNutrition.macros.calories >= 0;
}

/** @deprecated use mapUsdaRecord — kept for existing smoke test */
export function mapUsdaRecordLegacy(raw: Record<string, unknown>) {
  return mapUsdaRecord({
    fdcId: Number(raw.fdcId ?? 0),
    description: String(raw.description ?? "Unknown food"),
    foodNutrients: [],
  });
}
