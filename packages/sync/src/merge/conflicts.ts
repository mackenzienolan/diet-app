/**
 * MVP conflict rules for food_log_entry sync:
 * - Same entry edited on two devices: latest updatedAt wins.
 * - Deleted entry wins over stale edit when delete timestamp is newer.
 * - Goal profile conflicts remain server-authoritative (handled in API).
 */

export type TimestampedRecord = {
  id: string;
  updatedAt: string;
  deletedAt?: string | null;
};

export type ConflictResolution<T extends TimestampedRecord> =
  | { winner: "local"; record: T }
  | { winner: "remote"; record: T }
  | { winner: "delete"; record: T };

export function resolveFoodLogEntryConflict<T extends TimestampedRecord>(
  local: T,
  remote: T,
): ConflictResolution<T> {
  const localDeleted = Boolean(local.deletedAt);
  const remoteDeleted = Boolean(remote.deletedAt);

  if (localDeleted && remoteDeleted) {
    const localDeleteTime = local.deletedAt!;
    const remoteDeleteTime = remote.deletedAt!;
    return localDeleteTime >= remoteDeleteTime
      ? { winner: "local", record: local }
      : { winner: "remote", record: remote };
  }

  if (localDeleted && !remoteDeleted) {
    if (local.deletedAt! >= remote.updatedAt) {
      return { winner: "delete", record: local };
    }
    return { winner: "remote", record: remote };
  }

  if (!localDeleted && remoteDeleted) {
    if (remote.deletedAt! >= local.updatedAt) {
      return { winner: "delete", record: remote };
    }
    return { winner: "local", record: local };
  }

  if (remote.updatedAt >= local.updatedAt) {
    return { winner: "remote", record: remote };
  }
  return { winner: "local", record: local };
}

export function shouldRejectStaleUpdate(input: {
  existingUpdatedAt: string;
  incomingUpdatedAt: string;
  existingDeletedAt?: string | null;
  incomingDeletedAt?: string | null;
}): boolean {
  if (input.incomingDeletedAt) {
    return false;
  }
  if (input.existingDeletedAt && input.existingDeletedAt >= input.incomingUpdatedAt) {
    return true;
  }
  return input.existingUpdatedAt > input.incomingUpdatedAt;
}
