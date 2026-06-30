import { getSourceLabel } from "@diet-app/domain";
import { normalizeSearchName } from "@diet-app/domain";
import type { ImportableFoodRecord } from "@diet-app/service-food-imports";
import type { FoodSearchResult } from "./types";

const SOURCE_RANK: Record<string, number> = {
  usda: 1,
  open_food_facts: 2,
};

function servingSummaryFromImport(record: ImportableFoodRecord): string {
  const unit = record.defaultNutrition.servingUnit.name;
  return `${record.defaultNutrition.servingQuantity} ${unit}`;
}

export function toSearchResult(record: ImportableFoodRecord, id: string): FoodSearchResult {
  const label = getSourceLabel(record.sourceType);
  return {
    id,
    name: record.name,
    brand: record.brand,
    barcode: record.barcode,
    sourceType: record.sourceType,
    confidence: record.confidence,
    verificationLevel: record.verificationLevel,
    sourceLabel: label.displayLabel,
    sourceHelpText: label.helpText,
    servingSummary: servingSummaryFromImport(record),
    macros: record.defaultNutrition.macros,
  };
}

export function rankSearchResults(query: string, items: FoodSearchResult[]): FoodSearchResult[] {
  const normalizedQuery = normalizeSearchName(query);
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);

  return [...items]
    .map((item) => {
      const normalizedName = normalizeSearchName(item.name, item.brand);
      let score = 0;

      if (item.barcode === query) score += 1000;
      if (normalizedName === normalizedQuery) score += 500;
      if (normalizedName.startsWith(normalizedQuery)) score += 200;

      const matchedTokens = queryTokens.filter((token) => normalizedName.includes(token)).length;
      score += matchedTokens * 50;

      if (normalizedName.includes(normalizedQuery)) score += 100;

      const typoDistance = levenshtein(normalizedName.slice(0, normalizedQuery.length + 3), normalizedQuery);
      if (typoDistance <= 2) score += 80 - typoDistance * 20;

      score += (3 - (SOURCE_RANK[item.sourceType] ?? 3)) * 10;

      return { item, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}

function levenshtein(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,
        matrix[i]![j - 1]! + 1,
        matrix[i - 1]![j - 1]! + cost,
      );
    }
  }

  return matrix[a.length]![b.length]!;
}
