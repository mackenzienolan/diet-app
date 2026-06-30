export const SYNC_VERSION = "0.0.0";

export type SyncEntity = {
  id: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type SyncPullRequest = {
  since: string | null;
  limit: number;
};

export type SyncPushRequest = {
  changes: SyncEntity[];
};

export function mergeSyncEntities(local: SyncEntity, remote: SyncEntity): SyncEntity {
  if (remote.updatedAt >= local.updatedAt) {
    return remote;
  }
  return local;
}
