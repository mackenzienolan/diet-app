export type AiScanEntitlement = {
  userId: string;
  aiScanLimit: number;
  aiScansUsed: number;
};

export type MeteringResult =
  | { allowed: true; entitlement: AiScanEntitlement }
  | { allowed: false; reason: "disabled" | "limit_reached"; message: string };

const DEFAULT_BETA_LIMIT = 5;

export function isAiScanDisabled(): boolean {
  return process.env.AI_SCANS_DISABLED === "true" || process.env.AI_SCANS_ENABLED === "false";
}

export function getDefaultAiScanLimit(): number {
  const parsed = Number(process.env.AI_SCAN_DEFAULT_LIMIT ?? DEFAULT_BETA_LIMIT);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_BETA_LIMIT;
}

export function checkAiScanMetering(entitlement: AiScanEntitlement): MeteringResult {
  if (isAiScanDisabled()) {
    return {
      allowed: false,
      reason: "disabled",
      message: "AI photo logging is temporarily unavailable.",
    };
  }

  if (entitlement.aiScansUsed >= entitlement.aiScanLimit) {
    return {
      allowed: false,
      reason: "limit_reached",
      message: "You have reached your AI scan limit for this period.",
    };
  }

  return { allowed: true, entitlement };
}
