export const SYNC_VERSION = "0.1.0";

/**
 * MVP sync strategy:
 * - Client-generated stable UUIDs for all entities.
 * - updatedAt + nullable deletedAt tombstones for soft deletes.
 * - Last-write-wins for user-owned drafts/settings (devices, private foods).
 * - Server rejects unsafe goal_profiles updates and malformed nutrition snapshots.
 * - food_log_entries are append-friendly; conflicts resolve by latest updatedAt unless deleted.
 */

import { z } from "zod";

export const syncableEntityNameSchema = z.enum([
  "user_profile",
  "device",
  "goal_profile",
  "food_item",
  "food_serving_unit",
  "food_log_entry",
  "ai_scan",
  "weight_check_in",
  "subscription_entitlement",
]);
export type SyncableEntityName = z.infer<typeof syncableEntityNameSchema>;

export const deletedRecordSchema = z.object({
  entityName: syncableEntityNameSchema,
  recordId: z.string().uuid(),
  deletedAt: z.string().datetime(),
});
export type DeletedRecord = z.infer<typeof deletedRecordSchema>;

export const clientMutationEnvelopeSchema = z.object({
  entityName: syncableEntityNameSchema,
  recordId: z.string().uuid(),
  payload: z.record(z.unknown()),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
  clientRevision: z.number().int().nonnegative().optional(),
});
export type ClientMutationEnvelope = z.infer<typeof clientMutationEnvelopeSchema>;

export const pushChangesRequestSchema = z.object({
  deviceId: z.string().uuid(),
  mutations: z.array(clientMutationEnvelopeSchema).min(1),
});
export type PushChangesRequest = z.infer<typeof pushChangesRequestSchema>;

export const syncConflictSchema = z.object({
  entityName: syncableEntityNameSchema,
  recordId: z.string().uuid(),
  reason: z.enum([
    "server_newer",
    "unsafe_goal",
    "invalid_nutrition_snapshot",
    "duplicate_barcode",
    "forbidden_entitlement_change",
  ]),
  message: z.string(),
  serverUpdatedAt: z.string().datetime().optional(),
  clientUpdatedAt: z.string().datetime(),
});
export type SyncConflict = z.infer<typeof syncConflictSchema>;

export const pushChangesResponseSchema = z.object({
  accepted: z.array(z.string().uuid()),
  conflicts: z.array(syncConflictSchema),
  serverTime: z.string().datetime(),
});
export type PushChangesResponse = z.infer<typeof pushChangesResponseSchema>;

export const pullChangesRequestSchema = z.object({
  deviceId: z.string().uuid(),
  since: z.string().datetime().nullable(),
  entityNames: z.array(syncableEntityNameSchema).optional(),
  limit: z.number().int().positive().max(500).default(100),
});
export type PullChangesRequest = z.infer<typeof pullChangesRequestSchema>;

export const pulledEntityChangeSchema = z.object({
  entityName: syncableEntityNameSchema,
  recordId: z.string().uuid(),
  payload: z.record(z.unknown()),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
});
export type PulledEntityChange = z.infer<typeof pulledEntityChangeSchema>;

export const pullChangesResponseSchema = z.object({
  changes: z.array(pulledEntityChangeSchema),
  deletions: z.array(deletedRecordSchema),
  cursor: z.string().datetime(),
  hasMore: z.boolean(),
});
export type PullChangesResponse = z.infer<typeof pullChangesResponseSchema>;

/** Last-write-wins merge for safe user-owned draft entities. */
export type SyncEntity = {
  id: string;
  updatedAt: string;
  deletedAt: string | null;
};

export function mergeSyncEntities(local: SyncEntity, remote: SyncEntity): SyncEntity {
  if (remote.updatedAt >= local.updatedAt) {
    return remote;
  }
  return local;
}

export const SYNC_CONFLICT_RULES: Record<
  SyncableEntityName,
  "lww" | "server_validates" | "append_only"
> = {
  user_profile: "lww",
  device: "lww",
  goal_profile: "server_validates",
  food_item: "lww",
  food_serving_unit: "lww",
  food_log_entry: "append_only",
  ai_scan: "lww",
  weight_check_in: "lww",
  subscription_entitlement: "server_validates",
};

export {
  resolveFoodLogEntryConflict,
  shouldRejectStaleUpdate,
} from "./merge/conflicts";
export type { ConflictResolution, TimestampedRecord } from "./merge/conflicts";

export { createDiaryRepository, entryToFoodLogEntry } from "./diary/repository";
export type {
  CreateFoodLogEntryInput,
  DiaryDay,
  DiaryDayEntry,
  DiaryRepository,
  DiaryTotals,
  RecentFood,
  UpdateFoodLogEntryInput,
} from "./diary/repository";

export { createWeightCheckInRepository } from "./weight/repository";
export type {
  CreateWeightCheckInInput,
  UpdateWeightCheckInInput,
  WeightCheckInRepository,
} from "./weight/repository";

export { createSyncService } from "./client/sync-service";
export type {
  SyncApiClient,
  SyncServiceDeps,
  SyncServiceState,
  SyncServiceStatus,
} from "./client/sync-service";

export * from "./local";
