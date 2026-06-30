import { describe, expect, test } from "bun:test";
import { AnalyticsEvents, ANALYTICS_VERSION, trackEvent } from "./index";

describe("@diet-app/analytics", () => {
  test("tracks named events", () => {
    const event = trackEvent(AnalyticsEvents.APP_OPENED);
    expect(event.name).toBe("app_opened");
  });

  test("exports version", () => {
    expect(ANALYTICS_VERSION).toBe("0.0.0");
  });
});
