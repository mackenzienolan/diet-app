import { randomUUID } from "crypto";
import type { WeightCheckIn, WeightUnit } from "@diet-app/domain";
import { weightCheckInSchema } from "@diet-app/domain";
import type { ClientMutationEnvelope } from "../index";
import type { LocalStore, LocalWeightCheckIn } from "../local";

export type CreateWeightCheckInInput = {
  userId: string;
  localDate: string;
  weight: number;
  unit: WeightUnit;
  source?: LocalWeightCheckIn["source"];
};

export type UpdateWeightCheckInInput = {
  localDate?: string;
  weight?: number;
  unit?: WeightUnit;
};

function toMutationPayload(entry: LocalWeightCheckIn): Record<string, unknown> {
  return weightCheckInSchema.parse({
    id: entry.id,
    userId: entry.userId,
    localDate: entry.localDate,
    weight: entry.weight,
    unit: entry.unit,
    source: entry.source,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    deletedAt: entry.deletedAt ?? null,
  });
}

function buildMutation(entry: LocalWeightCheckIn): ClientMutationEnvelope {
  return {
    entityName: "weight_check_in",
    recordId: entry.id,
    payload: toMutationPayload(entry),
    updatedAt: entry.updatedAt,
    deletedAt: entry.deletedAt ?? null,
  };
}

export type WeightCheckInRepository = ReturnType<typeof createWeightCheckInRepository>;

export function createWeightCheckInRepository(store: LocalStore) {
  return {
    async createWeightCheckIn(input: CreateWeightCheckInInput): Promise<LocalWeightCheckIn> {
      const now = new Date().toISOString();
      const entry: LocalWeightCheckIn = {
        id: randomUUID(),
        userId: input.userId,
        localDate: input.localDate,
        weight: input.weight,
        unit: input.unit,
        source: input.source ?? "manual",
        createdAt: now,
        updatedAt: now,
      };

      weightCheckInSchema.parse({
        ...entry,
        deletedAt: null,
      });

      await store.insertOrUpdateWeightCheckIn(entry);
      await store.enqueuePendingMutation(buildMutation(entry));
      return entry;
    },

    async updateWeightCheckIn(
      id: string,
      input: UpdateWeightCheckInInput,
    ): Promise<LocalWeightCheckIn> {
      const existing = await store.getWeightCheckIn(id);
      if (!existing || existing.deletedAt) {
        throw new Error("Weight check-in not found");
      }

      const now = new Date().toISOString();
      const updated: LocalWeightCheckIn = {
        ...existing,
        localDate: input.localDate ?? existing.localDate,
        weight: input.weight ?? existing.weight,
        unit: input.unit ?? existing.unit,
        updatedAt: now,
      };

      await store.insertOrUpdateWeightCheckIn(updated);
      await store.enqueuePendingMutation(buildMutation(updated));
      return updated;
    },

    async deleteWeightCheckIn(id: string): Promise<void> {
      const existing = await store.getWeightCheckIn(id);
      if (!existing || existing.deletedAt) {
        throw new Error("Weight check-in not found");
      }

      const now = new Date().toISOString();
      const tombstoned: LocalWeightCheckIn = {
        ...existing,
        updatedAt: now,
        deletedAt: now,
      };

      await store.insertOrUpdateWeightCheckIn(tombstoned);
      await store.recordDeletedRecord("weight_check_in", id, now);
      await store.enqueuePendingMutation(buildMutation(tombstoned));
    },

    async listWeightCheckIns(): Promise<LocalWeightCheckIn[]> {
      return store.listWeightCheckIns();
    },

    toDomain(entry: LocalWeightCheckIn): WeightCheckIn {
      return weightCheckInSchema.parse({
        ...entry,
        deletedAt: entry.deletedAt ?? null,
      });
    },
  };
}
