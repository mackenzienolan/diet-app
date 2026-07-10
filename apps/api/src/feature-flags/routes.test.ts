import { describe, expect, test } from "bun:test";
import { checkAiScanMetering } from "../ai-scans/metering";
import { resolveServerFeatureFlags } from "./routes";

describe("feature flag bootstrap enforcement", () => {
  test("server AI disable overrides stale client-enabled flag", () => {
    const previous = process.env.AI_SCANS_DISABLED;
    process.env.AI_SCANS_DISABLED = "true";

    const flags = resolveServerFeatureFlags({
      ai_photo_logging_enabled: true,
      ai_scan_free_limit: 99,
    });

    expect(flags.aiPhotoLoggingEnabled).toBe(false);

    const metering = checkAiScanMetering({
      userId: "user",
      aiScanLimit: flags.aiScanFreeLimit,
      aiScansUsed: 0,
    });
    expect(metering.allowed).toBe(false);
    if (!metering.allowed) {
      expect(metering.reason).toBe("disabled");
    }

    if (previous === undefined) delete process.env.AI_SCANS_DISABLED;
    else process.env.AI_SCANS_DISABLED = previous;
  });

  test("server limit caps client flag even when client claims a higher free limit", () => {
    const previousDisabled = process.env.AI_SCANS_DISABLED;
    const previousLimit = process.env.AI_SCAN_DEFAULT_LIMIT;
    delete process.env.AI_SCANS_DISABLED;
    process.env.AI_SCAN_DEFAULT_LIMIT = "3";

    const flags = resolveServerFeatureFlags({
      ai_photo_logging_enabled: true,
      ai_scan_free_limit: 50,
    });

    expect(flags.aiScanFreeLimit).toBe(3);

    const metering = checkAiScanMetering({
      userId: "user",
      aiScanLimit: flags.aiScanFreeLimit,
      aiScansUsed: 3,
    });
    expect(metering.allowed).toBe(false);
    if (!metering.allowed) {
      expect(metering.reason).toBe("limit_reached");
    }

    if (previousDisabled !== undefined) process.env.AI_SCANS_DISABLED = previousDisabled;
    if (previousLimit === undefined) delete process.env.AI_SCAN_DEFAULT_LIMIT;
    else process.env.AI_SCAN_DEFAULT_LIMIT = previousLimit;
  });
});
