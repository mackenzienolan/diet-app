import { describe, expect, test } from "bun:test";
import {
  AnalyticsEvents,
  ANALYTICS_VERSION,
  FOOD_LOGGING_EVENTS,
  noopAnalyticsAdapter,
  sanitizeFoodLogAnalytics,
  trackEvent,
  trackFoodLogEvent,
  TRUST_ONBOARDING_EVENTS,
} from "./index";

describe("@diet-app/analytics", () => {
  test("tracks named events via no-op adapter", () => {
    const event = trackEvent(AnalyticsEvents.APP_OPENED);
    expect(event.name).toBe("app_opened");
    expect(() => noopAnalyticsAdapter.track(AnalyticsEvents.SIGNUP_STARTED)).not.toThrow();
  });

  test("exports version", () => {
    expect(ANALYTICS_VERSION).toBe("0.1.0");
  });

  test("trust onboarding events use consistent snake_case names", () => {
    for (const name of TRUST_ONBOARDING_EVENTS) {
      expect(name).toMatch(/^[a-z0-9_]+$/);
    }
    expect(TRUST_ONBOARDING_EVENTS).toContain("pricing_viewed_before_signup");
    expect(TRUST_ONBOARDING_EVENTS).toContain("gentle_mode_selected");
  });

  test("food logging events use consistent snake_case names", () => {
    for (const name of FOOD_LOGGING_EVENTS) {
      expect(name).toMatch(/^[a-z0-9_]+$/);
    }
    expect(FOOD_LOGGING_EVENTS).toContain("food_log_saved");
  });

  test("sanitizeFoodLogAnalytics omits sensitive diary fields", () => {
    const sanitized = sanitizeFoodLogAnalytics({
      sourceType: "usda",
      mealGroup: "lunch",
      confidenceLabel: "high",
      calories: 500,
      foodName: "Secret meal",
      proteinGrams: 40,
    });

    expect(sanitized).toEqual({
      sourceType: "usda",
      mealGroup: "lunch",
      confidenceLabel: "high",
    });
    expect(sanitized).not.toHaveProperty("calories");
    expect(sanitized).not.toHaveProperty("foodName");
  });

  test("trackFoodLogEvent applies sanitization", () => {
    const event = trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_SAVED, {
      sourceType: "manual_quick_add",
      calories: 200,
    });
    expect(event.properties).toEqual({ sourceType: "manual_quick_add" });
  });
});
