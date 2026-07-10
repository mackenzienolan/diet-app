import {
  DEFAULT_FEATURE_FLAGS,
  resolveFeatureFlags,
  type FeatureFlagValues,
} from "@diet-app/analytics";
import { getAuthToken } from "./auth-storage";

let cachedFlags: FeatureFlagValues | null = null;

function apiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";
}

export function getCachedFeatureFlags(): FeatureFlagValues {
  return cachedFlags ?? DEFAULT_FEATURE_FLAGS;
}

export async function fetchFeatureFlags(): Promise<FeatureFlagValues> {
  try {
    const token = await getAuthToken();
    if (!token) {
      cachedFlags = DEFAULT_FEATURE_FLAGS;
      return cachedFlags;
    }

    const response = await fetch(`${apiBaseUrl()}/v1/bootstrap`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      cachedFlags = DEFAULT_FEATURE_FLAGS;
      return cachedFlags;
    }

    const body = (await response.json()) as { flags?: Record<string, unknown> };
    cachedFlags = resolveFeatureFlags(body.flags ?? null);
    return cachedFlags;
  } catch {
    cachedFlags = DEFAULT_FEATURE_FLAGS;
    return cachedFlags;
  }
}

export function resetFeatureFlagCache() {
  cachedFlags = null;
}
