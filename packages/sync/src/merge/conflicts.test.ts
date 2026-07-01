import { describe, expect, test } from "bun:test";
import { resolveFoodLogEntryConflict, shouldRejectStaleUpdate, type TimestampedRecord } from "./conflicts";

describe("food log conflict rules", () => {
  test("update/update resolves to latest updatedAt", () => {
    const local = {
      id: "1",
      updatedAt: "2026-06-30T10:00:00.000Z",
      deletedAt: null,
    };
    const remote = {
      id: "1",
      updatedAt: "2026-06-30T11:00:00.000Z",
      deletedAt: null,
    };

    const resolution = resolveFoodLogEntryConflict(local, remote);
    expect(resolution.winner).toBe("remote");
    expect(resolution.record.updatedAt).toBe(remote.updatedAt);
  });

  test("delete wins over stale edit when delete is newer", () => {
    const local = {
      id: "1",
      updatedAt: "2026-06-30T12:00:00.000Z",
      deletedAt: "2026-06-30T12:00:00.000Z",
    };
    const remote = {
      id: "1",
      updatedAt: "2026-06-30T11:00:00.000Z",
      deletedAt: null,
    };

    const resolution = resolveFoodLogEntryConflict(local, remote as TimestampedRecord);
    expect(resolution.winner).toBe("delete");
  });

  test("shouldRejectStaleUpdate rejects older edits after delete", () => {
    expect(
      shouldRejectStaleUpdate({
        existingUpdatedAt: "2026-06-30T12:00:00.000Z",
        incomingUpdatedAt: "2026-06-30T11:00:00.000Z",
        existingDeletedAt: "2026-06-30T12:00:00.000Z",
        incomingDeletedAt: null,
      }),
    ).toBe(true);
  });
});
