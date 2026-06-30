import { describe, expect, test } from "bun:test";
import {
  clientMutationEnvelopeSchema,
  mergeSyncEntities,
  pullChangesRequestSchema,
  pullChangesResponseSchema,
  pushChangesRequestSchema,
  pushChangesResponseSchema,
  SYNC_VERSION,
} from "./index";

const now = "2026-06-30T12:00:00.000Z";
const deviceId = "550e8400-e29b-41d4-a716-446655440001";
const recordId = "550e8400-e29b-41d4-a716-446655440010";

describe("@diet-app/sync", () => {
  test("merges by updatedAt", () => {
    const local = { id: "1", updatedAt: "2026-01-01T00:00:00Z", deletedAt: null };
    const remote = { id: "1", updatedAt: "2026-01-02T00:00:00Z", deletedAt: null };
    expect(mergeSyncEntities(local, remote).updatedAt).toBe(remote.updatedAt);
  });

  test("exports version", () => {
    expect(SYNC_VERSION).toBe("0.1.0");
  });

  test("parses push changes request", () => {
    const parsed = pushChangesRequestSchema.parse({
      deviceId,
      mutations: [
        {
          entityName: "food_log_entry",
          recordId,
          payload: { mealGroup: "lunch" },
          updatedAt: now,
        },
      ],
    });
    expect(parsed.mutations).toHaveLength(1);
  });

  test("parses push changes response with conflicts", () => {
    const parsed = pushChangesResponseSchema.parse({
      accepted: [],
      conflicts: [
        {
          entityName: "goal_profile",
          recordId,
          reason: "unsafe_goal",
          message: "Target calories below safe floor",
          clientUpdatedAt: now,
        },
      ],
      serverTime: now,
    });
    expect(parsed.conflicts[0]?.reason).toBe("unsafe_goal");
  });

  test("parses pull changes request and response", () => {
    const request = pullChangesRequestSchema.parse({
      deviceId,
      since: null,
      limit: 50,
    });
    expect(request.limit).toBe(50);

    const response = pullChangesResponseSchema.parse({
      changes: [
        {
          entityName: "weight_check_in",
          recordId,
          payload: { weight: 72.5 },
          updatedAt: now,
        },
      ],
      deletions: [
        {
          entityName: "food_log_entry",
          recordId: "550e8400-e29b-41d4-a716-446655440099",
          deletedAt: now,
        },
      ],
      cursor: now,
      hasMore: false,
    });
    expect(response.changes).toHaveLength(1);
    expect(response.deletions).toHaveLength(1);
  });

  test("round-trips client mutation envelope", () => {
    const envelope = clientMutationEnvelopeSchema.parse({
      entityName: "device",
      recordId,
      payload: { platform: "ios" },
      updatedAt: now,
      deletedAt: null,
    });
    expect(envelope.entityName).toBe("device");
  });
});
