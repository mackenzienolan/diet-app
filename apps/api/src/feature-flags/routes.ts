import { Hono } from "hono";
import {
  DEFAULT_FEATURE_FLAGS,
  FeatureFlagKeys,
  resolveFeatureFlags,
  type FeatureFlagValues,
} from "@diet-app/analytics";
import { getDefaultAiScanLimit, isAiScanDisabled } from "../ai-scans/metering";
import type { AuthInstance } from "../auth/create-auth";

export type FeatureFlagRouteDeps = {
  auth: AuthInstance;
  /** Optional override for tests — otherwise env + defaults. */
  resolveFlags?: () => FeatureFlagValues;
};

/**
 * Bootstrap safe feature-flag values for mobile UX.
 * AI disable/limit from env always win over remote flag payloads — client flags are hints only.
 */
export function resolveServerFeatureFlags(
  remote?: Partial<Record<string, unknown>> | null,
): FeatureFlagValues {
  const resolved = resolveFeatureFlags(remote);
  const serverDisabled = isAiScanDisabled();
  const serverLimit = getDefaultAiScanLimit();

  return {
    ...resolved,
    // Server cost controls are authoritative.
    aiPhotoLoggingEnabled: serverDisabled ? false : resolved.aiPhotoLoggingEnabled,
    aiScanFreeLimit: Math.min(resolved.aiScanFreeLimit, serverLimit),
  };
}

export function createFeatureFlagRoutes(deps: FeatureFlagRouteDeps) {
  return new Hono().get("/v1/bootstrap", async (c) => {
    const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
    if (!session?.user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const flags =
      deps.resolveFlags?.() ??
      resolveServerFeatureFlags({
        [FeatureFlagKeys.AI_PHOTO_LOGGING_ENABLED]:
          process.env.FEATURE_AI_PHOTO_LOGGING_ENABLED ?? DEFAULT_FEATURE_FLAGS.aiPhotoLoggingEnabled,
        [FeatureFlagKeys.AI_SCAN_FREE_LIMIT]:
          process.env.FEATURE_AI_SCAN_FREE_LIMIT ?? getDefaultAiScanLimit(),
        [FeatureFlagKeys.ONBOARDING_PRICING_COPY_VARIANT]:
          process.env.FEATURE_ONBOARDING_PRICING_COPY_VARIANT ??
          DEFAULT_FEATURE_FLAGS.onboardingPricingCopyVariant,
        [FeatureFlagKeys.GENTLE_MODE_PROMPT_VARIANT]:
          process.env.FEATURE_GENTLE_MODE_PROMPT_VARIANT ??
          DEFAULT_FEATURE_FLAGS.gentleModePromptVariant,
        [FeatureFlagKeys.BETA_COHORT_ACCESS]:
          process.env.FEATURE_BETA_COHORT_ACCESS ?? DEFAULT_FEATURE_FLAGS.betaCohortAccess,
      });

    return c.json({
      flags,
      /** Explicit reminder for clients: never treat flags as entitlement. */
      enforcement: {
        aiScansDisabled: isAiScanDisabled(),
        aiScanDefaultLimit: getDefaultAiScanLimit(),
      },
    });
  });
}
