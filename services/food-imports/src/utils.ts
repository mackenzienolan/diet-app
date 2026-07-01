import { normalizeSearchName } from "@diet-app/domain";

export { normalizeSearchName };

export function pickNutrient(
  nutrients: Array<{ nutrientId?: number; value?: number }>,
  id: number,
): number | undefined {
  const match = nutrients.find((nutrient) => nutrient.nutrientId === id);
  return typeof match?.value === "number" ? match.value : undefined;
}

export function roundMacro(value: number): number {
  return Math.round(value * 100) / 100;
}
