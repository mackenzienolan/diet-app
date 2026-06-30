export const ANALYTICS_VERSION = "0.1.0";

export const AnalyticsEvents = {
  APP_OPENED: "app_opened",
  DIARY_ENTRY_CREATED: "diary_entry_created",
  FOOD_SEARCHED: "food_searched",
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

export const TRUST_ONBOARDING_EVENTS = [
  AnalyticsEvents.PRICING_VIEWED_BEFORE_SIGNUP,
  AnalyticsEvents.SIGNUP_STARTED,
  AnalyticsEvents.SIGNUP_COMPLETED,
  AnalyticsEvents.GOAL_SETUP_STARTED,
  AnalyticsEvents.GOAL_SETUP_COMPLETED,
  AnalyticsEvents.GOAL_SAFETY_WARNING_SHOWN,
  AnalyticsEvents.GENTLE_MODE_SELECTED,
] as const;
