import { openDatabaseSync } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { createLocalStore, runLocalStoreMigrations, type LocalStore } from "@diet-app/sync/local";

let cachedStore: LocalStore | null = null;

export async function getExpoLocalStore(): Promise<LocalStore> {
  if (cachedStore) {
    return cachedStore;
  }

  const expoDb = openDatabaseSync("diet_app_local.db");
  const db = drizzle(expoDb);
  runLocalStoreMigrations(db as unknown as Parameters<typeof runLocalStoreMigrations>[0]);
  cachedStore = createLocalStore(db as unknown as Parameters<typeof createLocalStore>[0]);
  return cachedStore;
}
