import { hc } from "hono/client";
import type { ApiRoutes } from "@diet-app/api/app";

export const API_CLIENT_VERSION = "0.1.0";

export type ApiErrorCode =
  | "unauthorized"
  | "validation_failed"
  | "network_error"
  | "unknown";

export type ApiError = {
  code: ApiErrorCode;
  message: string;
  status?: number;
  details?: Array<{ code: string; message: string }>;
};

export type AuthSession = {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
};

export type MeResponse = {
  user: {
    id: string;
    email: string;
    displayName: string | null;
  };
  session: {
    id: string;
    expiresAt: string;
  };
  goalProfile: Record<string, unknown> | null;
};

const SENSITIVE_KEYS = new Set(["password", "token", "authorization", "secret"]);

export function normalizeApiError(status: number, body: unknown): ApiError {
  if (status === 401) {
    return { code: "unauthorized", message: "Please sign in again.", status };
  }

  if (status === 422 && body && typeof body === "object" && "errors" in body) {
    const errors = (body as { errors?: Array<{ code: string; message: string }> }).errors ?? [];
    return {
      code: "validation_failed",
      message: errors[0]?.message ?? "Please check your input and try again.",
      status,
      details: errors,
    };
  }

  if (body && typeof body === "object" && "message" in body) {
    return {
      code: "unknown",
      message: String((body as { message: unknown }).message),
      status,
    };
  }

  return {
    code: status >= 500 ? "network_error" : "unknown",
    message: "Something went wrong. Please try again.",
    status,
  };
}

export function sanitizeForLogging(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) =>
      SENSITIVE_KEYS.has(key.toLowerCase()) ? [key, "[redacted]"] : [key, entry],
    ),
  );
}

export type ApiClientOptions = {
  baseUrl: string;
  getToken?: () => string | null | Promise<string | null>;
  setToken?: (token: string | null) => void | Promise<void>;
  fetch?: (input: string, init?: { headers?: Record<string, string>; method?: string; body?: string }) => Promise<Response>;
};

export function createApiClient(options: ApiClientOptions) {
  const fetchImpl = options.fetch ?? globalThis.fetch.bind(globalThis);

  async function authHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
    const token = options.getToken ? await options.getToken() : null;
    return {
      ...extra,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  const rpc = hc<ApiRoutes>(options.baseUrl);

  return {
    rpc,

    async signUp(input: { email: string; password: string; name: string }) {
      const response = await fetchImpl(`${options.baseUrl}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = (await response.json()) as AuthSession & { message?: string };
      if (!response.ok) {
        throw normalizeApiError(response.status, body);
      }
      if (body.token) {
        await options.setToken?.(body.token);
      }
      return body;
    },

    async signIn(input: { email: string; password: string }) {
      const response = await fetchImpl(`${options.baseUrl}/api/auth/sign-in/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = (await response.json()) as AuthSession & { message?: string };
      if (!response.ok) {
        throw normalizeApiError(response.status, body);
      }
      if (body.token) {
        await options.setToken?.(body.token);
      }
      return body;
    },

    async signOut() {
      const response = await fetchImpl(`${options.baseUrl}/api/auth/sign-out`, {
        method: "POST",
        headers: await authHeaders({ "Content-Type": "application/json" }),
      });
      await options.setToken?.(null);
      if (!response.ok) {
        throw normalizeApiError(response.status, await response.json().catch(() => null));
      }
    },

    async getMe(): Promise<MeResponse> {
      const response = await fetchImpl(`${options.baseUrl}/v1/me`, {
        headers: await authHeaders(),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw normalizeApiError(response.status, body);
      }
      return body as MeResponse;
    },

    async saveGoalProfile(input: Record<string, unknown>) {
      const response = await fetchImpl(`${options.baseUrl}/v1/profile/goal`, {
        method: "PUT",
        headers: await authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(input),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw normalizeApiError(response.status, body);
      }
      return body as { goalProfile: Record<string, unknown> };
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
