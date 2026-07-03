import type { AiDetectedFoodDraft, AiScanRecord, CreateAiScanRequest } from "@diet-app/domain";
import { getAuthToken } from "./auth-storage";
import Constants from "expo-constants";

const baseUrl =
  Constants.expoConfig?.extra?.apiUrl ??
  process.env.EXPO_PUBLIC_API_URL ??
  "http://localhost:3001";

async function authHeaders(extra?: Record<string, string>) {
  const token = await getAuthToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export type CreateAiScanResponse = {
  scan: AiScanRecord;
  uploadUrl?: string;
  uploadToken?: string;
};

export async function createAiScan(input: CreateAiScanRequest): Promise<CreateAiScanResponse> {
  const response = await fetch(`${baseUrl}/v1/ai-scans`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      body && typeof body === "object" && "message" in body
        ? String((body as { message: string }).message)
        : "Could not start AI scan",
    );
  }
  return body as CreateAiScanResponse;
}

export async function getAiScan(scanId: string): Promise<AiScanRecord> {
  const response = await fetch(`${baseUrl}/v1/ai-scans/${encodeURIComponent(scanId)}`, {
    headers: await authHeaders(),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error("Could not load scan status");
  }
  return (body as { scan: AiScanRecord }).scan;
}

export async function confirmAiScan(
  scanId: string,
  input: {
    items: AiDetectedFoodDraft[];
    mealGroup: string;
    localDate: string;
    finalLogEntryIds: string[];
  },
): Promise<AiScanRecord> {
  const response = await fetch(`${baseUrl}/v1/ai-scans/${encodeURIComponent(scanId)}/confirm`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error("Could not confirm scan");
  }
  return (body as { scan: AiScanRecord }).scan;
}

export async function rejectAiScan(scanId: string, reason?: string): Promise<AiScanRecord> {
  const response = await fetch(`${baseUrl}/v1/ai-scans/${encodeURIComponent(scanId)}/reject`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ reason }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error("Could not reject scan");
  }
  return (body as { scan: AiScanRecord }).scan;
}

export async function pollAiScanUntilDone(
  scanId: string,
  options?: { timeoutMs?: number; intervalMs?: number },
): Promise<AiScanRecord> {
  const timeoutMs = options?.timeoutMs ?? 15_000;
  const intervalMs = options?.intervalMs ?? 500;
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    const scan = await getAiScan(scanId);
    if (scan.status === "completed" || scan.status === "failed" || scan.status === "cancelled") {
      return scan;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error("Scan timed out");
}
