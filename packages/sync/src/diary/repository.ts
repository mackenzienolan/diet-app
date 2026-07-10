import { randomUUID } from "crypto";
import type { FoodLogEntry, MealGroup, NutritionSnapshot } from "@diet-app/domain";
import { foodLogEntrySchema } from "@diet-app/domain";
import type { ClientMutationEnvelope } from "../index";
import type { LocalFoodLogEntry, LocalStore } from "../local";

export type DiaryDayEntry = LocalFoodLogEntry;

export type DiaryDay = {
  date: string;
  entries: DiaryDayEntry[];
  byMeal: Record<MealGroup, DiaryDayEntry[]>;
};

export type DiaryTotals = {
  calories: number;
  proteinGrams: number;
  carbohydrateGrams: number;
  fatGrams: number;
  entryCount: number;
};

export type RecentFood = {
  foodItemId?: string;
  foodName: string;
  brand?: string;
  source: string;
  lastLoggedAt: string;
  lastMealGroup: string;
  nutritionSnapshot: NutritionSnapshot;
  trustMetadata: Record<string, unknown>;
};

export type CreateFoodLogEntryInput = {
  userId: string;
  localDate: string;
  mealGroup: MealGroup;
  source: string;
  foodItemId?: string;
  quantity: number;
  servingUnitId: string;
  nutritionSnapshot: NutritionSnapshot;
  trustMetadata: Record<string, unknown>;
};

export type UpdateFoodLogEntryInput = {
  quantity?: number;
  servingUnitId?: string;
  mealGroup?: MealGroup;
  nutritionSnapshot?: NutritionSnapshot;
};

function scaleSnapshotMacros(snapshot: NutritionSnapshot, quantity: number): DiaryTotals {
  const scale = quantity / snapshot.servingQuantity;
  return {
    calories: snapshot.macros.calories * scale,
    proteinGrams: snapshot.macros.proteinGrams * scale,
    carbohydrateGrams: snapshot.macros.carbohydrateGrams * scale,
    fatGrams: snapshot.macros.fatGrams * scale,
    entryCount: 1,
  };
}

function addTotals(a: DiaryTotals, b: DiaryTotals): DiaryTotals {
  return {
    calories: a.calories + b.calories,
    proteinGrams: a.proteinGrams + b.proteinGrams,
    carbohydrateGrams: a.carbohydrateGrams + b.carbohydrateGrams,
    fatGrams: a.fatGrams + b.fatGrams,
    entryCount: a.entryCount + b.entryCount,
  };
}

function emptyTotals(): DiaryTotals {
  return {
    calories: 0,
    proteinGrams: 0,
    carbohydrateGrams: 0,
    fatGrams: 0,
    entryCount: 0,
  };
}

function groupByMeal(entries: DiaryDayEntry[]): Record<MealGroup, DiaryDayEntry[]> {
  const groups: Record<MealGroup, DiaryDayEntry[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
    custom: [],
  };
  for (const entry of entries) {
    const meal = entry.mealGroup as MealGroup;
    if (groups[meal]) {
      groups[meal].push(entry);
    } else {
      groups.custom.push(entry);
    }
  }
  return groups;
}

function toMutationPayload(entry: LocalFoodLogEntry): Record<string, unknown> {
  return foodLogEntrySchema.parse({
    id: entry.id,
    userId: entry.userId,
    foodItemId: entry.foodItemId,
    localDate: entry.localDate,
    loggedAt: entry.loggedAt,
    mealGroup: entry.mealGroup,
    source: entry.source,
    quantity: entry.quantity,
    servingUnitId: entry.servingUnitId,
    nutritionSnapshot: entry.nutritionSnapshot,
    trustMetadata: entry.trustMetadata,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    deletedAt: entry.deletedAt ?? null,
  });
}

function buildMutation(entry: LocalFoodLogEntry): ClientMutationEnvelope {
  return {
    entityName: "food_log_entry",
    recordId: entry.id,
    payload: toMutationPayload(entry),
    updatedAt: entry.updatedAt,
    deletedAt: entry.deletedAt ?? null,
  };
}

export type DiaryRepository = ReturnType<typeof createDiaryRepository>;

export function createDiaryRepository(store: LocalStore) {
  return {
    async createFoodLogEntry(input: CreateFoodLogEntryInput): Promise<LocalFoodLogEntry> {
      const now = new Date().toISOString();
      const entry: LocalFoodLogEntry = {
        id: randomUUID(),
        userId: input.userId,
        foodItemId: input.foodItemId,
        localDate: input.localDate,
        loggedAt: now,
        mealGroup: input.mealGroup,
        source: input.source,
        quantity: input.quantity,
        servingUnitId: input.servingUnitId,
        nutritionSnapshot: input.nutritionSnapshot,
        trustMetadata: input.trustMetadata,
        createdAt: now,
        updatedAt: now,
      };

      foodLogEntrySchema.parse({
        ...entry,
        nutritionSnapshot: input.nutritionSnapshot,
        trustMetadata: input.trustMetadata,
      });

      await store.insertOrUpdateFoodLogEntry(entry);
      await store.enqueuePendingMutation(buildMutation(entry));
      return entry;
    },

    async updateFoodLogEntry(
      entryId: string,
      input: UpdateFoodLogEntryInput,
    ): Promise<LocalFoodLogEntry> {
      const existing = await store.getFoodLogEntry(entryId);
      if (!existing || existing.deletedAt) {
        throw new Error("Food log entry not found");
      }

      const now = new Date().toISOString();
      const updated: LocalFoodLogEntry = {
        ...existing,
        quantity: input.quantity ?? existing.quantity,
        servingUnitId: input.servingUnitId ?? existing.servingUnitId,
        mealGroup: input.mealGroup ?? existing.mealGroup,
        nutritionSnapshot: input.nutritionSnapshot ?? existing.nutritionSnapshot,
        updatedAt: now,
      };

      await store.insertOrUpdateFoodLogEntry(updated);
      await store.enqueuePendingMutation(buildMutation(updated));
      return updated;
    },

    async deleteFoodLogEntry(entryId: string): Promise<void> {
      const existing = await store.getFoodLogEntry(entryId);
      if (!existing || existing.deletedAt) {
        throw new Error("Food log entry not found");
      }

      const now = new Date().toISOString();
      const tombstoned: LocalFoodLogEntry = {
        ...existing,
        updatedAt: now,
        deletedAt: now,
      };

      await store.insertOrUpdateFoodLogEntry(tombstoned);
      await store.recordDeletedRecord("food_log_entry", entryId, now);
      await store.enqueuePendingMutation(buildMutation(tombstoned));
    },

    async listDiaryDay(date: string): Promise<DiaryDay> {
      const entries = await store.listFoodLogEntriesForDate(date);
      return {
        date,
        entries,
        byMeal: groupByMeal(entries),
      };
    },

    async listDiaryDaysInRange(startDate: string, endDate: string): Promise<DiaryDay[]> {
      const entries = await store.listFoodLogEntriesInRange(startDate, endDate);
      const byDate = new Map<string, DiaryDayEntry[]>();
      for (const entry of entries) {
        const list = byDate.get(entry.localDate) ?? [];
        list.push(entry);
        byDate.set(entry.localDate, list);
      }

      return [...byDate.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, dayEntries]) => ({
          date,
          entries: dayEntries,
          byMeal: groupByMeal(dayEntries),
        }));
    },

    async listRecentFoods(limit = 10): Promise<RecentFood[]> {
      const entries = await store.listRecentFoodLogEntries(limit * 3);
      const seen = new Set<string>();
      const recent: RecentFood[] = [];

      for (const entry of entries) {
        const snapshot = entry.nutritionSnapshot as NutritionSnapshot;
        const key = entry.foodItemId ?? snapshot.foodName;
        if (seen.has(key)) continue;
        seen.add(key);
        recent.push({
          foodItemId: entry.foodItemId,
          foodName: snapshot.foodName,
          brand: snapshot.brand,
          source: entry.source,
          lastLoggedAt: entry.loggedAt,
          lastMealGroup: entry.mealGroup,
          nutritionSnapshot: snapshot,
          trustMetadata: entry.trustMetadata,
        });
        if (recent.length >= limit) break;
      }

      return recent;
    },

    async copyMealFromDate(input: {
      userId: string;
      sourceDate: string;
      sourceMealGroup: MealGroup;
      targetDate: string;
      targetMealGroup?: MealGroup;
    }): Promise<LocalFoodLogEntry[]> {
      const sourceDay = await store.listFoodLogEntriesForDate(input.sourceDate);
      const toCopy = sourceDay.filter((entry) => entry.mealGroup === input.sourceMealGroup);
      const copied: LocalFoodLogEntry[] = [];

      for (const source of toCopy) {
        const entry = await this.createFoodLogEntry({
          userId: input.userId,
          localDate: input.targetDate,
          mealGroup: (input.targetMealGroup ?? input.sourceMealGroup) as MealGroup,
          source: source.source,
          foodItemId: source.foodItemId,
          quantity: source.quantity,
          servingUnitId: source.servingUnitId,
          nutritionSnapshot: source.nutritionSnapshot as NutritionSnapshot,
          trustMetadata: source.trustMetadata,
        });
        copied.push(entry);
      }

      return copied;
    },

    calculateDiaryTotals(entries: DiaryDayEntry[]): DiaryTotals {
      return entries.reduce((totals, entry) => {
        const snapshot = entry.nutritionSnapshot as NutritionSnapshot;
        return addTotals(totals, scaleSnapshotMacros(snapshot, entry.quantity));
      }, emptyTotals());
    },
  };
}

export function entryToFoodLogEntry(entry: LocalFoodLogEntry): FoodLogEntry {
  return foodLogEntrySchema.parse({
    id: entry.id,
    userId: entry.userId,
    foodItemId: entry.foodItemId,
    localDate: entry.localDate,
    loggedAt: entry.loggedAt,
    mealGroup: entry.mealGroup,
    source: entry.source,
    quantity: entry.quantity,
    servingUnitId: entry.servingUnitId,
    nutritionSnapshot: entry.nutritionSnapshot,
    trustMetadata: entry.trustMetadata,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    deletedAt: entry.deletedAt ?? null,
  });
}
