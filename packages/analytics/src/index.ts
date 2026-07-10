export const ANALYTICS_VERSION = "0.2.0";

export { AnalyticsEvents, type AnalyticsAdapter, type AnalyticsEventName } from "./types";
export {
  sanitizeAnalyticsProperties,
  sanitizeFoodLogAnalytics,
  bucketElapsedMs,
} from "./sanitize";
export {
  createPostHogAdapter,
  type PostHogClientLike,
  type PostHogAdapterOptions,
} from "./posthog";
export {
  FeatureFlagKeys,
  DEFAULT_FEATURE_FLAGS,
  resolveFeatureFlags,
  type FeatureFlagKey,
  type FeatureFlagValues,
} from "./feature-flags";
export {
  analyticsEventPayloadSchemas,
  parseAnalyticsEventPayload,
  type AnalyticsEventPayloadMap,
} from "./schemas";

import type { AnalyticsAdapter, AnalyticsEventName } from "./types";
import { sanitizeAnalyticsProperties } from "./sanitize";
import { AnalyticsEvents } from "./types";

export const noopAnalyticsAdapter: AnalyticsAdapter = {
  track() {
    /* no-op until PostHog is configured */
  },
};

let activeAdapter: AnalyticsAdapter = noopAnalyticsAdapter;

export function setAnalyticsAdapter(adapter: AnalyticsAdapter) {
  activeAdapter = adapter;
}

export function getAnalyticsAdapter(): AnalyticsAdapter {
  return activeAdapter;
}

export function trackEvent(name: AnalyticsEventName, properties?: Record<string, unknown>) {
  const safe = sanitizeAnalyticsProperties(properties);
  activeAdapter.track(name, safe);
  return { name, properties: safe, capturedAt: new Date().toISOString() };
}

export const FOOD_LOGGING_EVENTS = [
  AnalyticsEvents.FOOD_LOG_STARTED,
  AnalyticsEvents.FIRST_FOOD_LOGGED,
  AnalyticsEvents.FOOD_LOG_SAVED,
  AnalyticsEvents.FOOD_LOG_DELETED,
  AnalyticsEvents.MANUAL_QUICK_ADD_SAVED,
  AnalyticsEvents.BARCODE_FOOD_LOGGED,
  AnalyticsEvents.BARCODE_LOOKUP_SUCCEEDED,
  AnalyticsEvents.BARCODE_LOOKUP_NOT_FOUND,
  AnalyticsEvents.SEARCH_FOOD_LOGGED,
  AnalyticsEvents.OFFLINE_LOG_SAVED,
  AnalyticsEvents.SYNC_FAILED,
  AnalyticsEvents.SYNC_RECOVERED,
] as const;

export const AI_SCAN_EVENTS = [
  AnalyticsEvents.AI_SCAN_STARTED,
  AnalyticsEvents.AI_SCAN_COMPLETED,
  AnalyticsEvents.AI_SCAN_EDITED_BEFORE_SAVE,
  AnalyticsEvents.AI_SCAN_REJECTED,
] as const;

export const TRUST_PROGRESS_EVENTS = [
  AnalyticsEvents.WEEKLY_PROGRESS_VIEWED,
  AnalyticsEvents.TRUST_SURVEY_ANSWERED,
] as const;

export const TRUST_ONBOARDING_EVENTS = [
  AnalyticsEvents.PRICING_VIEWED_BEFORE_SIGNUP,
  AnalyticsEvents.SIGNUP_STARTED,
  AnalyticsEvents.SIGNUP_COMPLETED,
  AnalyticsEvents.GOAL_SETUP_STARTED,
  AnalyticsEvents.GOAL_SETUP_COMPLETED,
  AnalyticsEvents.GOAL_SAFETY_WARNING_SHOWN,
  AnalyticsEvents.GENTLE_MODE_SELECTED,
] as const;

/** Activation / retention metrics that dashboards should derive from these events. */
export const ACTIVATION_RETENTION_METRICS = [
  "first_session_food_log_rate",
  "time_to_first_food_log",
  "d1_retention",
  "d7_retention",
  "d30_retention",
  "meals_logged_per_active_user_per_week",
  "ai_scan_edit_rate",
  "ai_scan_reject_rate",
  "trust_rating_average",
  "pricing_viewed_before_signup",
] as const;

export function trackFoodLogEvent(
  name: AnalyticsEventName,
  properties?: Record<string, unknown>,
) {
  return trackEvent(name, sanitizeAnalyticsProperties(properties));
}
