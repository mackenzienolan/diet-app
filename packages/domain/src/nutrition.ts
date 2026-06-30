import { z } from "zod";
import { foodServingUnitIdSchema } from "./ids";

export const macroNutrientsSchema = z.object({
  calories: z.number().nonnegative(),
  proteinGrams: z.number().nonnegative(),
  carbohydrateGrams: z.number().nonnegative(),
  fatGrams: z.number().nonnegative(),
});
export type MacroNutrients = z.infer<typeof macroNutrientsSchema>;

export const microNutrientsSchema = z.object({
  fiberGrams: z.number().nonnegative().optional(),
  sugarGrams: z.number().nonnegative().optional(),
  saturatedFatGrams: z.number().nonnegative().optional(),
  sodiumMilligrams: z.number().nonnegative().optional(),
  vitaminDMcg: z.number().nonnegative().optional(),
  calciumMilligrams: z.number().nonnegative().optional(),
  ironMilligrams: z.number().nonnegative().optional(),
  potassiumMilligrams: z.number().nonnegative().optional(),
});
export type MicroNutrients = z.infer<typeof microNutrientsSchema>;

export const servingUnitSchema = z.object({
  id: foodServingUnitIdSchema,
  name: z.string().min(1),
  gramsMultiplier: z.number().positive().optional(),
  householdMeasure: z.string().optional(),
});
export type ServingUnit = z.infer<typeof servingUnitSchema>;

export const nutritionPerServingSchema = z.object({
  servingQuantity: z.number().positive(),
  servingUnit: servingUnitSchema,
  macros: macroNutrientsSchema,
  micros: microNutrientsSchema.optional(),
});
export type NutritionPerServing = z.infer<typeof nutritionPerServingSchema>;

/** Immutable nutrition values captured at log time — independent of live food_items rows. */
export const nutritionSnapshotSchema = nutritionPerServingSchema.extend({
  capturedAt: z.string().datetime(),
  foodName: z.string().min(1),
  brand: z.string().optional(),
});
export type NutritionSnapshot = z.infer<typeof nutritionSnapshotSchema>;
