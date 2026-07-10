import { beforeEach, describe, expect, test } from "bun:test";
import {
  markFoodLoggedForTrustMetrics,
  markTrustSurveyAnswered,
  resetTrustMetricPrefsForTests,
  shouldShowTrustSurvey,
} from "./trust-metrics";

describe("trust metrics prefs", () => {
  beforeEach(() => {
    resetTrustMetricPrefsForTests();
  });

  test("detects first food log and survey threshold", async () => {
    const first = await markFoodLoggedForTrustMetrics();
    expect(first.isFirst).toBe(true);
    expect(await shouldShowTrustSurvey(5)).toBe(false);

    for (let i = 0; i < 4; i += 1) {
      await markFoodLoggedForTrustMetrics();
    }
    expect(await shouldShowTrustSurvey(5)).toBe(true);

    await markTrustSurveyAnswered();
    expect(await shouldShowTrustSurvey(5)).toBe(false);
  });
});
