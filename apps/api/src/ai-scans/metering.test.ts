import { describe, expect, test } from "bun:test";
import { checkAiScanMetering, getDefaultAiScanLimit, isAiScanDisabled } from "./metering";

describe("ai scan metering", () => {
  test("default beta limit is low", () => {
    expect(getDefaultAiScanLimit()).toBe(5);
  });

  test("blocks when feature disabled", () => {
    const previous = process.env.AI_SCANS_DISABLED;
    process.env.AI_SCANS_DISABLED = "true";
    const result = checkAiScanMetering({
      userId: "user",
      aiScanLimit: 5,
      aiScansUsed: 0,
    });
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.reason).toBe("disabled");
    }
    if (previous === undefined) delete process.env.AI_SCANS_DISABLED;
    else process.env.AI_SCANS_DISABLED = previous;
  });

  test("blocks when limit reached", () => {
    const previous = process.env.AI_SCANS_DISABLED;
    delete process.env.AI_SCANS_DISABLED;
    expect(isAiScanDisabled()).toBe(false);
    const result = checkAiScanMetering({
      userId: "user",
      aiScanLimit: 2,
      aiScansUsed: 2,
    });
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.reason).toBe("limit_reached");
    }
    if (previous !== undefined) process.env.AI_SCANS_DISABLED = previous;
  });
});
