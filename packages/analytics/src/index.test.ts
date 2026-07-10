import { beforeEach, describe, expect, test } from "bun:test";
import {
  ACTIVATION_RETENTION_METRICS,
  AI_SCAN_EVENTS,
  AnalyticsEvents,
  ANALYTICS_VERSION,
  createPostHogAdapter,
  DEFAULT_FEATURE_FLAGS,
  FeatureFlagKeys,
  FOOD_LOGGING_EVENTS,
  noopAnalyticsAdapter,
  parseAnalyticsEventPayload,
  resolveFeatureFlags,
  sanitizeAnalyticsProperties,
  sanitizeFoodLogAnalytics,
  setAnalyticsAdapter,
  trackEvent,
  trackFoodLogEvent,
  TRUST_ONBOARDING_EVENTS,
  TRUST_PROGRESS_EVENTS,
} from "./index";

describe("@diet-app/analytics", () => {
  beforeEach(() => {
    setAnalyticsAdapter(noopAnalyticsAdapter);
  });

  test("tracks named events via no-op adapter", () => {
    const event = trackEvent(AnalyticsEvents.APP_OPENED);
    expect(event.name).toBe("app_opened");
    expect(() => noopAnalyticsAdapter.track(AnalyticsEvents.SIGNUP_STARTED)).not.toThrow();
  });

  test("exports version", () => {
    expect(ANALYTICS_VERSION).toBe("0.2.0");
  });

  test("trust onboarding events use consistent snake_case names", () => {
    for (const name of TRUST_ONBOARDING_EVENTS) {
      expect(name).toMatch(/^[a-z0-9_]+$/);
    }
    expect(TRUST_ONBOARDING_EVENTS).toContain("pricing_viewed_before_signup");
    expect(TRUST_ONBOARDING_EVENTS).toContain("gentle_mode_selected");
  });

  test("food logging and trust events use consistent snake_case names", () => {
    for (const name of [...FOOD_LOGGING_EVENTS, ...AI_SCAN_EVENTS, ...TRUST_PROGRESS_EVENTS]) {
      expect(name).toMatch(/^[a-z0-9_]+$/);
    }
    expect(FOOD_LOGGING_EVENTS).toContain("food_log_saved");
    expect(FOOD_LOGGING_EVENTS).toContain("first_food_logged");
    expect(AI_SCAN_EVENTS).toContain("ai_scan_edited_before_save");
    expect(TRUST_PROGRESS_EVENTS).toContain("trust_survey_answered");
  });

  test("activation metrics map to event constants", () => {
    expect(ACTIVATION_RETENTION_METRICS).toContain("first_session_food_log_rate");
    expect(ACTIVATION_RETENTION_METRICS).toContain("trust_rating_average");
    expect(ACTIVATION_RETENTION_METRICS).toContain("pricing_viewed_before_signup");
    expect(AnalyticsEvents.FIRST_FOOD_LOGGED).toBe("first_food_logged");
    expect(AnalyticsEvents.TRUST_SURVEY_ANSWERED).toBe("trust_survey_answered");
    expect(AnalyticsEvents.PRICING_VIEWED_BEFORE_SIGNUP).toBe("pricing_viewed_before_signup");
    expect(AnalyticsEvents.AI_SCAN_EDITED_BEFORE_SAVE).toBe("ai_scan_edited_before_save");
    expect(AnalyticsEvents.AI_SCAN_REJECTED).toBe("ai_scan_rejected");
  });

  test("sanitizeAnalyticsProperties omits sensitive diary and health fields", () => {
    const sanitized = sanitizeAnalyticsProperties({
      sourceType: "usda",
      mealGroup: "lunch",
      confidenceLabel: "high",
      calories: 500,
      foodName: "Secret meal",
      proteinGrams: 40,
      weight: 180,
      dateOfBirth: "1990-01-01",
      sex: "female",
      heightCm: 170,
      notes: "felt bloated",
      imageMetadata: { width: 1024 },
      gentleMode: true,
      featureFlagCohort: "beta",
      rating: 4,
    });

    expect(sanitized).toEqual({
      sourceType: "usda",
      mealGroup: "lunch",
      confidenceLabel: "high",
      gentleMode: true,
      featureFlagCohort: "beta",
      rating: 4,
    });
    expect(sanitized).not.toHaveProperty("calories");
    expect(sanitized).not.toHaveProperty("foodName");
    expect(sanitized).not.toHaveProperty("weight");
    expect(sanitized).not.toHaveProperty("notes");
  });

  test("sanitizeFoodLogAnalytics remains compatible", () => {
    const sanitized = sanitizeFoodLogAnalytics({
      sourceType: "manual_quick_add",
      calories: 200,
    });
    expect(sanitized).toEqual({ sourceType: "manual_quick_add" });
  });

  test("trackFoodLogEvent applies sanitization through adapter", () => {
    const captured: Array<{ name: string; properties?: Record<string, unknown> }> = [];
    setAnalyticsAdapter({
      track(name, properties) {
        captured.push({ name, properties });
      },
    });

    const event = trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_SAVED, {
      sourceType: "manual_quick_add",
      calories: 200,
      foodName: "Pizza",
    });
    expect(event.properties).toEqual({ sourceType: "manual_quick_add" });
    expect(captured[0]?.properties).toEqual({ sourceType: "manual_quick_add" });
  });

  test("PostHog adapter safe-lists payloads before capture", () => {
    const captures: Array<Record<string, unknown>> = [];
    const adapter = createPostHogAdapter({
      client: {
        capture({ event, properties }) {
          captures.push({ event, properties });
        },
      },
      superProperties: { featureFlagCohort: "beta" },
    });

    adapter.track(AnalyticsEvents.AI_SCAN_COMPLETED, {
      confidenceLabel: "medium",
      weight: 82.4,
      foodName: "Burger",
    });

    expect(captures[0]).toEqual({
      event: "ai_scan_completed",
      properties: {
        featureFlagCohort: "beta",
        confidenceLabel: "medium",
      },
    });
  });

  test("typed trust survey payload requires rating 1-5", () => {
    expect(
      parseAnalyticsEventPayload(AnalyticsEvents.TRUST_SURVEY_ANSWERED, { rating: 5 }),
    ).toEqual({ rating: 5 });
    expect(() =>
      parseAnalyticsEventPayload(AnalyticsEvents.TRUST_SURVEY_ANSWERED, { rating: 9 }),
    ).toThrow();
  });

  test("feature flags resolve with defaults and remote overrides", () => {
    expect(resolveFeatureFlags(null)).toEqual(DEFAULT_FEATURE_FLAGS);
    const resolved = resolveFeatureFlags({
      [FeatureFlagKeys.AI_PHOTO_LOGGING_ENABLED]: false,
      [FeatureFlagKeys.AI_SCAN_FREE_LIMIT]: 2,
      [FeatureFlagKeys.ONBOARDING_PRICING_COPY_VARIANT]: "trust_first",
      [FeatureFlagKeys.BETA_COHORT_ACCESS]: true,
    });
    expect(resolved.aiPhotoLoggingEnabled).toBe(false);
    expect(resolved.aiScanFreeLimit).toBe(2);
    expect(resolved.onboardingPricingCopyVariant).toBe("trust_first");
    expect(resolved.betaCohortAccess).toBe(true);
    expect(resolved.gentleModePromptVariant).toBe("control");
  });
});
