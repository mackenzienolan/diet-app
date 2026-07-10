const SENSITIVE_KEYS = new Set([
  "foodname",
  "food_name",
  "brand",
  "barcode",
  "calories",
  "proteingrams",
  "protein_grams",
  "carbohydrategrams",
  "carbohydrate_grams",
  "fatgrams",
  "fat_grams",
  "weight",
  "exact_weight",
  "exactweight",
  "nutrition",
  "nutrition_snapshot",
  "dateofbirth",
  "date_of_birth",
  "dob",
  "sex",
  "height",
  "heightcm",
  "height_cm",
  "notes",
  "note",
  "feedback",
  "feedback_text",
  "feedbacktext",
  "image",
  "image_metadata",
  "imagemetadata",
  "raw_image",
  "photo",
  "email",
  "name",
  "displayname",
  "display_name",
]);

const ALLOWED_KEYS = new Set([
  "source_type",
  "sourcetype",
  "meal_group",
  "mealgroup",
  "confidence",
  "confidence_label",
  "confidencelabel",
  "elapsed_ms",
  "elapsedms",
  "elapsed_time_bucket",
  "elapsedtimebucket",
  "offline",
  "reason",
  "gentle_mode",
  "gentlemode",
  "feature_flag_cohort",
  "featureflagcohort",
  "flag_key",
  "flagkey",
  "flag_value",
  "flagvalue",
  "rating",
  "edited",
  "item_count",
  "itemcount",
  "logged_days_count",
  "loggeddayscount",
  "has_weight_trend",
  "hasweighttrend",
  "calorie_display_mode",
  "caloriedisplaymode",
  "pricing_variant",
  "pricingvariant",
  "gentle_mode_prompt_variant",
  "gentlemodepromptvariant",
  "ai_photo_logging_enabled",
  "aiphotologgingenabled",
  "beta_cohort",
  "betacohort",
]);

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Strips diary/health details — only safe-listed metadata is forwarded. */
export function sanitizeAnalyticsProperties(
  properties?: Record<string, unknown>,
): Record<string, unknown> {
  if (!properties) return {};

  return Object.fromEntries(
    Object.entries(properties).filter(([key]) => {
      const normalized = normalizeKey(key);
      if (SENSITIVE_KEYS.has(normalized) || SENSITIVE_KEYS.has(key.toLowerCase())) {
        return false;
      }
      return (
        ALLOWED_KEYS.has(normalized) || ALLOWED_KEYS.has(key) || ALLOWED_KEYS.has(key.toLowerCase())
      );
    }),
  );
}

/** @deprecated Prefer sanitizeAnalyticsProperties — kept for Plan 006 call sites. */
export function sanitizeFoodLogAnalytics(
  properties?: Record<string, unknown>,
): Record<string, unknown> {
  return sanitizeAnalyticsProperties(properties);
}

export function bucketElapsedMs(elapsedMs: number): string {
  if (elapsedMs < 5_000) return "0_5s";
  if (elapsedMs < 15_000) return "5_15s";
  if (elapsedMs < 60_000) return "15_60s";
  if (elapsedMs < 300_000) return "1_5m";
  return "5m_plus";
}
