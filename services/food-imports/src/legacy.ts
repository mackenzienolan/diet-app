export type FoodImportRecord = {
  source: "usda" | "open-food-facts";
  externalId: string;
  name: string;
};
