import type { PullChangesResponse, PushChangesRequest, PushChangesResponse } from "../index";
import { resolveFoodLogEntryConflict } from "../merge/conflicts";
import type { LocalFoodLogEntry, LocalStore } from "../local";

export type SyncApiClient = {
  pushChanges: (request: PushChangesRequest) => Promise<PushChangesResponse>;
  pullChanges: (since: string | null) => Promise<PullChangesResponse>;
};

export type SyncServiceStatus = "idle" | "syncing" | "failed" | "offline";

export type SyncServiceState = {
  status: SyncServiceStatus;
  lastError: string | null;
  lastSyncedAt: string | null;
  pendingCount: number;
};

export type SyncServiceDeps = {
  store: LocalStore;
  api: SyncApiClient;
  deviceId: string;
  getIsOnline: () => boolean;
  onStateChange?: (state: SyncServiceState) => void;
  backoffMs?: number;
};

const DEFAULT_BACKOFF_MS = 5_000;

export function createSyncService(deps: SyncServiceDeps) {
  let state: SyncServiceState = {
    status: "idle",
    lastError: null,
    lastSyncedAt: null,
    pendingCount: 0,
  };
  let backoffTimer: ReturnType<typeof setTimeout> | null = null;
  let syncing = false;

  function emit(next: Partial<SyncServiceState>) {
    state = { ...state, ...next };
    deps.onStateChange?.(state);
  }

  async function refreshPendingCount() {
    const pending = await deps.store.listPendingMutations();
    emit({ pendingCount: pending.length });
  }

  async function applyPulledEntry(payload: Record<string, unknown>) {
    const entry = payload as LocalFoodLogEntry;
    const existing = await deps.store.getFoodLogEntry(entry.id);
    if (!existing) {
      await deps.store.insertOrUpdateFoodLogEntry(entry);
      return;
    }

    const resolution = resolveFoodLogEntryConflict(existing, entry);
    await deps.store.insertOrUpdateFoodLogEntry(resolution.record);
    if (resolution.winner === "delete" && entry.deletedAt) {
      await deps.store.recordDeletedRecord("food_log_entry", entry.id, entry.deletedAt);
    }
  }

  async function pull(since: string | null) {
    const response = await deps.api.pullChanges(since);
    for (const change of response.changes) {
      if (change.entityName === "food_log_entry") {
        await applyPulledEntry(change.payload as LocalFoodLogEntry);
      }
    }
    for (const deletion of response.deletions) {
      if (deletion.entityName === "food_log_entry") {
        const existing = await deps.store.getFoodLogEntry(deletion.recordId);
        if (existing && !existing.deletedAt) {
          const tombstoned: LocalFoodLogEntry = {
            ...existing,
            deletedAt: deletion.deletedAt,
            updatedAt: deletion.deletedAt,
          };
          await deps.store.insertOrUpdateFoodLogEntry(tombstoned);
          await deps.store.recordDeletedRecord(
            "food_log_entry",
            deletion.recordId,
            deletion.deletedAt,
          );
        }
      }
    }
    await deps.store.setSyncCursor("food_log_entry", response.cursor);
    return response;
  }

  async function push() {
    const pending = await deps.store.listPendingMutations();
    if (pending.length === 0) {
      return null;
    }

    const response = await deps.api.pushChanges({
      deviceId: deps.deviceId,
      mutations: pending.map((mutation) => ({
        entityName: mutation.entityName,
        recordId: mutation.recordId,
        payload: mutation.payload,
        updatedAt: mutation.updatedAt,
        deletedAt: mutation.deletedAt ?? null,
        clientRevision: mutation.clientRevision,
      })),
    });

    const accepted = new Set(response.accepted);
    for (const mutation of pending) {
      if (accepted.has(mutation.recordId)) {
        await deps.store.markMutationSynced(mutation.id);
      } else {
        const conflict = response.conflicts.find((item) => item.recordId === mutation.recordId);
        await deps.store.markMutationFailed(
          mutation.id,
          conflict?.message ?? "Sync conflict or rejection",
        );
      }
    }

    return response;
  }

  async function syncNow(): Promise<boolean> {
    if (syncing) return false;
    if (!deps.getIsOnline()) {
      emit({ status: "offline", lastError: null });
      await refreshPendingCount();
      return false;
    }

    syncing = true;
    emit({ status: "syncing", lastError: null });

    try {
      await push();
      const cursor = await deps.store.getSyncCursor("food_log_entry");
      await pull(cursor);
      emit({
        status: "idle",
        lastError: null,
        lastSyncedAt: new Date().toISOString(),
      });
      await refreshPendingCount();
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Sync failed";
      emit({ status: "failed", lastError: message });
      await refreshPendingCount();
      scheduleRetry();
      return false;
    } finally {
      syncing = false;
    }
  }

  function scheduleRetry() {
    if (backoffTimer) {
      clearTimeout(backoffTimer);
    }
    backoffTimer = setTimeout(() => {
      void syncNow();
    }, deps.backoffMs ?? DEFAULT_BACKOFF_MS);
  }

  function onForeground() {
    void syncNow();
  }

  async function afterLocalMutation() {
    await refreshPendingCount();
    if (deps.getIsOnline()) {
      void syncNow();
    } else {
      emit({ status: "offline" });
    }
  }

  return {
    getState: () => state,
    syncNow,
    onForeground,
    afterLocalMutation,
    refreshPendingCount,
  };
}
