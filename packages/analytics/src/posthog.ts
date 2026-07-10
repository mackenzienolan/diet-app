import type { AnalyticsAdapter, AnalyticsEventName } from "./types";
import { sanitizeAnalyticsProperties } from "./sanitize";

export type PostHogClientLike = {
  capture: (args: {
    distinctId?: string;
    event: string;
    properties?: Record<string, unknown>;
  }) => void;
  identify?: (args: { distinctId: string; properties?: Record<string, unknown> }) => void;
};

export type PostHogAdapterOptions = {
  client: PostHogClientLike;
  distinctId?: string;
  /** Extra safe properties attached to every event (e.g. feature_flag_cohort). */
  superProperties?: Record<string, unknown>;
};

/**
 * PostHog analytics adapter.
 * Always safe-lists payloads before capture — never forwards raw food/weight/health fields.
 */
export function createPostHogAdapter(options: PostHogAdapterOptions): AnalyticsAdapter {
  return {
    track(name: AnalyticsEventName, properties?: Record<string, unknown>) {
      const safe = sanitizeAnalyticsProperties({
        ...options.superProperties,
        ...properties,
      });
      options.client.capture({
        distinctId: options.distinctId,
        event: name,
        properties: safe,
      });
    },
    identify(distinctId, properties) {
      options.client.identify?.({
        distinctId,
        properties: sanitizeAnalyticsProperties(properties),
      });
    },
  };
}
