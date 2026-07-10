import { describe, expect, test } from "bun:test";
import { DEFAULT_FEATURE_FLAGS, resolveFeatureFlags } from "@diet-app/analytics";
import { getCachedFeatureFlags, resetFeatureFlagCache } from "./feature-flags";

describe("mobile feature flags", () => {
  test("defaults when cache is empty", () => {
    resetFeatureFlagCache();
    expect(getCachedFeatureFlags()).toEqual(DEFAULT_FEATURE_FLAGS);
  });

  test("resolveFeatureFlags falls back safely for unknown variants", () => {
    const flags = resolveFeatureFlags({
      onboarding_pricing_copy_variant: "not-a-real-variant",
      ai_photo_logging_enabled: "true",
    });
    expect(flags.onboardingPricingCopyVariant).toBe("control");
    expect(flags.aiPhotoLoggingEnabled).toBe(true);
  });
});
