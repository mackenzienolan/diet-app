import type { ClientMutationEnvelope, SyncableEntityName } from "../index";

export type LocalFoodLogEntry = {
  id: string;
  userId: string;
  foodItemId?: string;
  localDate: string;
  loggedAt: string;
  mealGroup: string;
  source: string;
  quantity: number;
  servingUnitId: string;
  nutritionSnapshot: Record<string, unknown>;
  trustMetadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
};

export type LocalWeightCheckIn = {
  id: string;
  userId: string;
  localDate: string;
  weight: number;
  unit: "kg" | "lb";
  source: "manual" | "health_kit" | "google_fit";
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
};

export type PendingMutationRecord = ClientMutationEnvelope & {
  id: string;
  status: "pending" | "synced" | "failed";
  lastError?: string | null;
  createdAt: string;
};

export type LocalStoreDriver = {
  exec(sql: string): void;
  run(sql: string, params?: unknown[]): void;
  query<T extends Record<string, unknown>>(sql: string, params?: unknown[]): T[];
};

export type LocalStore = {
  initializeLocalStore(userId: string, deviceId: string): Promise<void>;
  insertOrUpdateFoodLogEntry(entry: LocalFoodLogEntry): Promise<void>;
  getFoodLogEntry(id: string): Promise<LocalFoodLogEntry | null>;
  listFoodLogEntriesForDate(date: string): Promise<LocalFoodLogEntry[]>;
  listRecentFoodLogEntries(limit: number): Promise<LocalFoodLogEntry[]>;
  listFoodLogEntriesInRange(startDate: string, endDate: string): Promise<LocalFoodLogEntry[]>;
  insertOrUpdateWeightCheckIn(entry: LocalWeightCheckIn): Promise<void>;
  getWeightCheckIn(id: string): Promise<LocalWeightCheckIn | null>;
  listWeightCheckIns(): Promise<LocalWeightCheckIn[]>;
  enqueuePendingMutation(mutation: ClientMutationEnvelope): Promise<string>;
  listPendingMutations(): Promise<PendingMutationRecord[]>;
  markMutationSynced(mutationId: string): Promise<void>;
  markMutationFailed(mutationId: string, error: string): Promise<void>;
  getSyncCursor(entity: SyncableEntityName): Promise<string | null>;
  setSyncCursor(entity: SyncableEntityName, cursor: string | null): Promise<void>;
  recordDeletedRecord(
    entityName: SyncableEntityName,
    recordId: string,
    deletedAt: string,
  ): Promise<void>;
  wipeLocalStore(): Promise<void>;
};

/** Placeholder for future SQLCipher or field-level encryption selection. */
export const LOCAL_STORE_ENCRYPTION_NOTE =
  "MVP stores diary data in platform SQLite without encryption. Auth tokens must use secure storage, not SQLite. SQLCipher or field-level encryption may be added before beta.";
