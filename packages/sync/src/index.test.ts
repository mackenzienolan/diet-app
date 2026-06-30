import { describe, expect, test } from "bun:test";
import { mergeSyncEntities, SYNC_VERSION } from "./index";

describe("@diet-app/sync", () => {
  test("merges by updatedAt", () => {
    const local = { id: "1", updatedAt: "2026-01-01T00:00:00Z", deletedAt: null };
    const remote = { id: "1", updatedAt: "2026-01-02T00:00:00Z", deletedAt: null };
    expect(mergeSyncEntities(local, remote).updatedAt).toBe(remote.updatedAt);
  });

  test("exports version", () => {
    expect(SYNC_VERSION).toBe("0.0.0");
  });
});
