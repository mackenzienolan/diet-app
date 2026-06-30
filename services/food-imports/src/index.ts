export type FoodImportRecord = {
  source: "usda" | "open-food-facts";
  externalId: string;
  name: string;
};

export function mapUsdaRecord(raw: Record<string, unknown>): FoodImportRecord {
  return {
    source: "usda",
    externalId: String(raw.fdcId ?? "unknown"),
    name: String(raw.description ?? "Unknown food"),
  };
}
