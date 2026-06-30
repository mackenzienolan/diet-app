export const PRICING_COPY = {
  headline: "Simple, transparent pricing",
  betaNotice:
    "Private beta: billing is not active yet. You can use the app without starting a trial or entering payment details.",
  freeTier: {
    title: "Free",
    price: "$0",
    features: [
      "Manual food logging",
      "Food search",
      "Limited barcode and AI scans",
      "Basic progress tracking",
      "Export and delete your data",
    ],
  },
  premiumTier: {
    title: "Premium",
    price: "Coming soon",
    features: [
      "Higher AI scan limits",
      "Advanced reports",
      "Future household sharing",
      "Future integrations",
    ],
  },
} as const;

export const WELCOME_COPY = {
  title: "Nutrition tracking without pressure",
  body: "See pricing and free limits before you create an account. Set goals safely, log meals calmly, and keep control of your data.",
} as const;
