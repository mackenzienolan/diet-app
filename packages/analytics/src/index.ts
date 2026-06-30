export const ANALYTICS_VERSION = "0.0.0";

export const AnalyticsEvents = {
  APP_OPENED: "app_opened",
  DIARY_ENTRY_CREATED: "diary_entry_created",
  FOOD_SEARCHED: "food_searched",
  ONBOARDING_COMPLETED: "onboarding_completed",
  SUBSCRIPTION_VIEWED: "subscription_viewed",
} as const;

export type AnalyticsEventName = (typeof AnalyticsEvents)[keyof typeof AnalyticsEvents];

export function trackEvent(name: AnalyticsEventName, properties?: Record<string, unknown>) {
  return { name, properties: properties ?? {}, capturedAt: new Date().toISOString() };
}
