import { describe, expect, test } from "bun:test";
import {
  AnalyticsEvents,
  ANALYTICS_VERSION,
  noopAnalyticsAdapter,
  trackEvent,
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
});
