import { AnalyticsEvents, trackFoodLogEvent } from "@diet-app/analytics";
import {
  createDiaryRepository,
  createSyncService,
  type DiaryRepository,
  type PullChangesResponse,
  type PushChangesResponse,
  type SyncServiceState,
} from "@diet-app/sync";
import { apiClient } from "./api-client";
import { getOrCreateDeviceId } from "./device-id";
import { getExpoLocalStore } from "../src/local/expo-local-store";

let diaryRepo: DiaryRepository | null = null;
let syncService: ReturnType<typeof createSyncService> | null = null;
const syncListeners = new Set<(state: SyncServiceState) => void>();
let online = true;

export function setDiaryOnline(isOnline: boolean) {
  online = isOnline;
}

export function subscribeSyncState(listener: (state: SyncServiceState) => void) {
  syncListeners.add(listener);
  if (syncService) {
    listener(syncService.getState());
  }
  return () => {
    syncListeners.delete(listener);
  };
}

function notifySyncState(state: SyncServiceState) {
  for (const listener of syncListeners) {
    listener(state);
  }
}

export async function ensureDiaryRuntime(userId: string) {
  const store = await getExpoLocalStore();
  const deviceId = await getOrCreateDeviceId();
  await store.initializeLocalStore(userId, deviceId);

  if (!diaryRepo) {
    diaryRepo = createDiaryRepository(store);
  }

  if (!syncService) {
    let previousStatus: SyncServiceState["status"] = "idle";
    syncService = createSyncService({
      store,
      deviceId,
      getIsOnline: () => online,
      api: {
        pushChanges: (request) =>
          apiClient.pushSyncChanges(request) as Promise<PushChangesResponse>,
        pullChanges: (since) =>
          apiClient.pullSyncChanges(since) as Promise<PullChangesResponse>,
      },
      onStateChange: (state) => {
        if (state.status === "failed" && previousStatus !== "failed") {
          trackFoodLogEvent(AnalyticsEvents.SYNC_FAILED, { reason: state.lastError ?? "unknown" });
        }
        if (state.status === "idle" && previousStatus === "failed") {
          trackFoodLogEvent(AnalyticsEvents.SYNC_RECOVERED);
        }
        previousStatus = state.status;
        notifySyncState(state);
      },
    });
  }

  return { store, repo: diaryRepo, sync: syncService };
}

export async function getDiaryRepository(userId: string) {
  const runtime = await ensureDiaryRuntime(userId);
  return runtime.repo;
}

export async function afterDiaryMutation(userId: string, options?: { offline?: boolean }) {
  const runtime = await ensureDiaryRuntime(userId);
  if (options?.offline) {
    trackFoodLogEvent(AnalyticsEvents.OFFLINE_LOG_SAVED, { offline: true });
  }
  await runtime.sync.afterLocalMutation();
}

export function onAppForeground(userId: string) {
  void ensureDiaryRuntime(userId).then((runtime) => runtime.sync.onForeground());
}
