export const FeatureFlagKeys = {
  AI_PHOTO_LOGGING_ENABLED: "ai_photo_logging_enabled",
  AI_SCAN_FREE_LIMIT: "ai_scan_free_limit",
  ONBOARDING_PRICING_COPY_VARIANT: "onboarding_pricing_copy_variant",
  GENTLE_MODE_PROMPT_VARIANT: "gentle_mode_prompt_variant",
  BETA_COHORT_ACCESS: "beta_cohort_access",
} as const;

export type FeatureFlagKey = (typeof FeatureFlagKeys)[keyof typeof FeatureFlagKeys];

export type FeatureFlagValues = {
  aiPhotoLoggingEnabled: boolean;
  aiScanFreeLimit: number;
  onboardingPricingCopyVariant: "control" | "value_first" | "trust_first";
  gentleModePromptVariant: "control" | "soft" | "explicit";
  betaCohortAccess: boolean;
};

/** Safe client defaults when PostHog/bootstrap is unavailable. */
export const DEFAULT_FEATURE_FLAGS: FeatureFlagValues = {
  aiPhotoLoggingEnabled: true,
  aiScanFreeLimit: 5,
  onboardingPricingCopyVariant: "control",
  gentleModePromptVariant: "control",
  betaCohortAccess: false,
};

function asBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return fallback;
}

function asLimit(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.floor(parsed);
}

function asPricingVariant(
  value: unknown,
  fallback: FeatureFlagValues["onboardingPricingCopyVariant"],
): FeatureFlagValues["onboardingPricingCopyVariant"] {
  if (value === "control" || value === "value_first" || value === "trust_first") return value;
  return fallback;
}

function asGentleVariant(
  value: unknown,
  fallback: FeatureFlagValues["gentleModePromptVariant"],
): FeatureFlagValues["gentleModePromptVariant"] {
  if (value === "control" || value === "soft" || value === "explicit") return value;
  return fallback;
}

/**
 * Merge remote flag payloads with defaults.
 * Client flags never authorize AI cost controls — server metering remains authoritative.
 */
export function resolveFeatureFlags(
  remote?: Partial<Record<string, unknown>> | null,
): FeatureFlagValues {
  const source = remote ?? {};
  return {
    aiPhotoLoggingEnabled: asBoolean(
      source[FeatureFlagKeys.AI_PHOTO_LOGGING_ENABLED] ?? source.aiPhotoLoggingEnabled,
      DEFAULT_FEATURE_FLAGS.aiPhotoLoggingEnabled,
    ),
    aiScanFreeLimit: asLimit(
      source[FeatureFlagKeys.AI_SCAN_FREE_LIMIT] ?? source.aiScanFreeLimit,
      DEFAULT_FEATURE_FLAGS.aiScanFreeLimit,
    ),
    onboardingPricingCopyVariant: asPricingVariant(
      source[FeatureFlagKeys.ONBOARDING_PRICING_COPY_VARIANT] ??
        source.onboardingPricingCopyVariant,
      DEFAULT_FEATURE_FLAGS.onboardingPricingCopyVariant,
    ),
    gentleModePromptVariant: asGentleVariant(
      source[FeatureFlagKeys.GENTLE_MODE_PROMPT_VARIANT] ?? source.gentleModePromptVariant,
      DEFAULT_FEATURE_FLAGS.gentleModePromptVariant,
    ),
    betaCohortAccess: asBoolean(
      source[FeatureFlagKeys.BETA_COHORT_ACCESS] ?? source.betaCohortAccess,
      DEFAULT_FEATURE_FLAGS.betaCohortAccess,
    ),
  };
}
