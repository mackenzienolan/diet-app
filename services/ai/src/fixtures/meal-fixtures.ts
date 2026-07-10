export const FIXTURE_SALAD = {
  id: "salad-bowl",
  description: "Clear overhead salad bowl photo",
  raw: {
    items: [
      {
        name: "Mixed green salad",
        estimatedQuantity: 1,
        estimatedServingUnit: "bowl",
        estimatedMacros: {
          calories: 320,
          proteinGrams: 12,
          carbohydrateGrams: 18,
          fatGrams: 22,
        },
        calorieRange: { min: 260, max: 380 },
        portionRange: { min: 0.75, max: 1.25 },
        confidence: "medium",
        uncertaintyNote: "Dressing amount is estimated",
      },
      {
        name: "Grilled chicken",
        estimatedQuantity: 4,
        estimatedServingUnit: "oz",
        estimatedMacros: {
          calories: 185,
          proteinGrams: 35,
          carbohydrateGrams: 0,
          fatGrams: 4,
        },
        confidence: "high",
      },
    ],
    summary: "Estimated salad bowl with grilled chicken",
    warnings: [],
  },
};

export const FIXTURE_UNKNOWN = {
  id: "blurry-meal",
  description: "Low-confidence blurry meal",
  raw: {
    items: [
      {
        name: "Unclear side dish",
        estimatedQuantity: 1,
        estimatedServingUnit: "serving",
        estimatedMacros: {
          calories: 150,
          proteinGrams: 4,
          carbohydrateGrams: 20,
          fatGrams: 6,
        },
        calorieRange: { min: 100, max: 220 },
        confidence: "low",
        uncertaintyNote: "Photo is too blurry to identify ingredients precisely",
      },
    ],
    summary: "Low-confidence estimate",
    warnings: ["Lighting is poor; review all values before saving"],
  },
};

export const EVALUATION_FIXTURES = [FIXTURE_SALAD, FIXTURE_UNKNOWN];
