export const ANALYTICS_VERSION = "0.1.0";

export const AnalyticsEvents = {
  APP_OPENED: "app_opened",
  DIARY_ENTRY_CREATED: "diary_entry_created",
  FOOD_SEARCHED: "food_searched",
  FOOD_LOG_STARTED: "food_log_started",
  FOOD_LOG_SAVED: "food_log_saved",
  FOOD_LOG_DELETED: "food_log_deleted",
  MANUAL_QUICK_ADD_SAVED: "manual_quick_add_saved",
  BARCODE_FOOD_LOGGED: "barcode_food_logged",
  SEARCH_FOOD_LOGGED: "search_food_logged",
  OFFLINE_LOG_SAVED: "offline_log_saved",
  SYNC_FAILED: "sync_failed",
  SYNC_RECOVERED: "sync_recovered",
  ONBOARDING_COMPLETED: "onboarding_completed",
  SUBSCRIPTION_VIEWED: "subscription_viewed",
  PRICING_VIEWED_BEFORE_SIGNUP: "pricing_viewed_before_signup",
  SIGNUP_STARTED: "signup_started",
  SIGNUP_COMPLETED: "signup_completed",
  GOAL_SETUP_STARTED: "goal_setup_started",
  GOAL_SETUP_COMPLETED: "goal_setup_completed",
  GOAL_SAFETY_WARNING_SHOWN: "goal_safety_warning_shown",
  GENTLE_MODE_SELECTED: "gentle_mode_selected",
} as const;

export type AnalyticsEventName = (typeof AnalyticsEvents)[keyof typeof AnalyticsEvents];

export type AnalyticsAdapter = {
  track: (name: AnalyticsEventName, properties?: Record<string, unknown>) => void;
};

export const noopAnalyticsAdapter: AnalyticsAdapter = {
  track() {
    /* no-op until PostHog is configured */
  },
};

let activeAdapter: AnalyticsAdapter = noopAnalyticsAdapter;

export function setAnalyticsAdapter(adapter: AnalyticsAdapter) {
  activeAdapter = adapter;
}

export function trackEvent(name: AnalyticsEventName, properties?: Record<string, unknown>) {
  activeAdapter.track(name, properties);
  return { name, properties: properties ?? {}, capturedAt: new Date().toISOString() };
}

export const FOOD_LOGGING_EVENTS = [
  AnalyticsEvents.FOOD_LOG_STARTED,
  AnalyticsEvents.FOOD_LOG_SAVED,
  AnalyticsEvents.FOOD_LOG_DELETED,
  AnalyticsEvents.MANUAL_QUICK_ADD_SAVED,
  AnalyticsEvents.BARCODE_FOOD_LOGGED,
  AnalyticsEvents.SEARCH_FOOD_LOGGED,
  AnalyticsEvents.OFFLINE_LOG_SAVED,
  AnalyticsEvents.SYNC_FAILED,
  AnalyticsEvents.SYNC_RECOVERED,
] as const;

const SENSITIVE_FOOD_LOG_KEYS = new Set([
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
  "nutrition",
  "nutrition_snapshot",
]);

const ALLOWED_FOOD_LOG_KEYS = new Set([
  "source_type",
  "sourceType",
  "meal_group",
  "mealGroup",
  "confidence",
  "confidence_label",
  "confidenceLabel",
  "elapsed_ms",
  "elapsedMs",
  "offline",
  "reason",
]);

/** Strips diary health details from analytics payloads — only safe metadata is forwarded. */
export function sanitizeFoodLogAnalytics(
  properties?: Record<string, unknown>,
): Record<string, unknown> {
  if (!properties) return {};

  return Object.fromEntries(
    Object.entries(properties).filter(([key]) => {
      const normalized = key.toLowerCase();
      if (SENSITIVE_FOOD_LOG_KEYS.has(normalized)) return false;
      return ALLOWED_FOOD_LOG_KEYS.has(key) || ALLOWED_FOOD_LOG_KEYS.has(normalized);
    }),
  );
}

export function trackFoodLogEvent(
  name: AnalyticsEventName,
  properties?: Record<string, unknown>,
) {
  return trackEvent(name, sanitizeFoodLogAnalytics(properties));
}

export const TRUST_ONBOARDING_EVENTS = [
  AnalyticsEvents.PRICING_VIEWED_BEFORE_SIGNUP,
  AnalyticsEvents.SIGNUP_STARTED,
  AnalyticsEvents.SIGNUP_COMPLETED,
  AnalyticsEvents.GOAL_SETUP_STARTED,
  AnalyticsEvents.GOAL_SETUP_COMPLETED,
  AnalyticsEvents.GOAL_SAFETY_WARNING_SHOWN,
  AnalyticsEvents.GENTLE_MODE_SELECTED,
] as const;
