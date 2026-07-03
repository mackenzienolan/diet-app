import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { aiScans, createDb, subscriptionEntitlements } from "@diet-app/db";
import type { AiScanRecord, ConfirmAiScanRequest, CreateAiScanRequest } from "@diet-app/domain";
import { aiScanId, aiScanRecordSchema } from "@diet-app/domain";
import type { AiScanEntitlement } from "./metering";
import { getDefaultAiScanLimit } from "./metering";

export type Db = ReturnType<typeof createDb>;

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapRow(row: typeof aiScans.$inferSelect): AiScanRecord {
  return aiScanRecordSchema.parse({
    id: aiScanId(row.id),
    userId: row.userId,
    status: row.status,
    imageRef: row.imageUrl
      ? {
          blobUrl: row.imageUrl,
          blobPath: row.imageUrl,
          expiresAt: toIso(row.updatedAt),
        }
      : undefined,
    detectedDraftItems: row.detectedDraftItems ?? [],
    finalLogEntryIds: row.finalLogEntryIds ?? [],
    provider: row.provider ?? undefined,
    model: row.model ?? undefined,
    costMetadata:
      row.estimatedCostUsd != null
        ? {
            provider: row.provider ?? "unknown",
            model: row.model ?? "unknown",
            estimatedCostUsd: Number(row.estimatedCostUsd),
          }
        : undefined,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  });
}

export type AiScanStore = {
  createScan: (
    userId: string,
    input: CreateAiScanRequest,
    imageRef?: AiScanRecord["imageRef"],
  ) => Promise<AiScanRecord>;
  getScan: (scanId: string, userId: string) => Promise<AiScanRecord | null>;
  updateScan: (
    scanId: string,
    userId: string,
    patch: Partial<
      Pick<
        AiScanRecord,
        | "status"
        | "detectedDraftItems"
        | "provider"
        | "model"
        | "costMetadata"
        | "errorMessage"
        | "imageRef"
        | "finalLogEntryIds"
        | "workflowRequestId"
        | "mealGroup"
        | "localDate"
      >
    >,
  ) => Promise<AiScanRecord | null>;
  getEntitlement: (userId: string) => Promise<AiScanEntitlement>;
  incrementScanUsage: (userId: string) => Promise<AiScanEntitlement>;
  confirmScan: (
    scanId: string,
    userId: string,
    input: ConfirmAiScanRequest,
    finalLogEntryIds: string[],
  ) => Promise<AiScanRecord | null>;
  rejectScan: (scanId: string, userId: string, reason?: string) => Promise<AiScanRecord | null>;
};

export function createDrizzleAiScanStore(db: Db): AiScanStore {
  return {
    async createScan(userId, input, imageRef) {
      const [row] = await db
        .insert(aiScans)
        .values({
          userId,
          status: "pending",
          imageUrl: imageRef?.blobUrl,
          detectedDraftItems: [],
          finalLogEntryIds: [],
        })
        .returning();
      return aiScanRecordSchema.parse({
        id: aiScanId(row!.id),
        userId,
        status: "pending",
        imageRef,
        detectedDraftItems: [],
        finalLogEntryIds: [],
        mealGroup: input.mealGroup,
        localDate: input.localDate,
        createdAt: toIso(row!.createdAt),
        updatedAt: toIso(row!.updatedAt),
      });
    },

    async getScan(scanId, userId) {
      const row = await db.query.aiScans.findFirst({
        where: eq(aiScans.id, scanId),
      });
      if (!row || row.userId !== userId) return null;
      return mapRow(row);
    },

    async updateScan(scanId, userId, patch) {
      const existing = await this.getScan(scanId, userId);
      if (!existing) return null;
      const [row] = await db
        .update(aiScans)
        .set({
          status: patch.status ?? existing.status,
          imageUrl: patch.imageRef?.blobUrl ?? existing.imageRef?.blobUrl,
          detectedDraftItems: patch.detectedDraftItems ?? existing.detectedDraftItems,
          finalLogEntryIds: patch.finalLogEntryIds ?? existing.finalLogEntryIds,
          provider: patch.provider ?? patch.costMetadata?.provider ?? existing.provider,
          model: patch.model ?? patch.costMetadata?.model ?? existing.model,
          estimatedCostUsd:
            patch.costMetadata?.estimatedCostUsd?.toString() ??
            existing.costMetadata?.estimatedCostUsd?.toString(),
          updatedAt: new Date(),
        })
        .where(eq(aiScans.id, scanId))
        .returning();
      return row ? mapRow(row) : null;
    },

    async getEntitlement(userId) {
      const row = await db.query.subscriptionEntitlements.findFirst({
        where: eq(subscriptionEntitlements.userId, userId),
      });
      if (!row) {
        return { userId, aiScanLimit: getDefaultAiScanLimit(), aiScansUsed: 0 };
      }
      return {
        userId,
        aiScanLimit: row.aiScanLimit,
        aiScansUsed: row.aiScansUsed,
      };
    },

    async incrementScanUsage(userId) {
      const row = await db.query.subscriptionEntitlements.findFirst({
        where: eq(subscriptionEntitlements.userId, userId),
      });
      if (!row) {
        await db.insert(subscriptionEntitlements).values({
          userId,
          aiScanLimit: getDefaultAiScanLimit(),
          aiScansUsed: 1,
        });
        return { userId, aiScanLimit: getDefaultAiScanLimit(), aiScansUsed: 1 };
      }
      const [updated] = await db
        .update(subscriptionEntitlements)
        .set({ aiScansUsed: row.aiScansUsed + 1, updatedAt: new Date() })
        .where(eq(subscriptionEntitlements.id, row.id))
        .returning();
      return {
        userId,
        aiScanLimit: updated!.aiScanLimit,
        aiScansUsed: updated!.aiScansUsed,
      };
    },

    async confirmScan(scanId, userId, input, finalLogEntryIds) {
      return this.updateScan(scanId, userId, {
        status: "confirmed",
        detectedDraftItems: input.items,
        finalLogEntryIds: finalLogEntryIds as AiScanRecord["finalLogEntryIds"],
        mealGroup: input.mealGroup,
        localDate: input.localDate,
      });
    },

    async rejectScan(scanId, userId, reason) {
      return this.updateScan(scanId, userId, {
        status: "rejected",
        errorMessage: reason,
      });
    },
  };
}

export function createMemoryAiScanStore(): AiScanStore & {
  entitlements: Map<string, AiScanEntitlement>;
} {
  const scans = new Map<string, AiScanRecord>();
  const entitlements = new Map<string, AiScanEntitlement>();

  function entitlementFor(userId: string): AiScanEntitlement {
    return (
      entitlements.get(userId) ?? {
        userId,
        aiScanLimit: getDefaultAiScanLimit(),
        aiScansUsed: 0,
      }
    );
  }

  return {
    async createScan(userId, input, imageRef) {
      const now = new Date().toISOString();
      const record = aiScanRecordSchema.parse({
        id: aiScanId(randomUUID()),
        userId,
        status: "pending",
        imageRef,
        detectedDraftItems: [],
        finalLogEntryIds: [],
        mealGroup: input.mealGroup,
        localDate: input.localDate,
        createdAt: now,
        updatedAt: now,
      });
      scans.set(`${userId}:${record.id}`, record);
      return record;
    },

    async getScan(scanId, userId) {
      return scans.get(`${userId}:${scanId}`) ?? null;
    },

    async updateScan(scanId, userId, patch) {
      const key = `${userId}:${scanId}`;
      const existing = scans.get(key);
      if (!existing) return null;
      const updated = aiScanRecordSchema.parse({
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      });
      scans.set(key, updated);
      return updated;
    },

    async getEntitlement(userId) {
      return entitlementFor(userId);
    },

    async incrementScanUsage(userId) {
      const current = entitlementFor(userId);
      const next = { ...current, aiScansUsed: current.aiScansUsed + 1 };
      entitlements.set(userId, next);
      return next;
    },

    async confirmScan(scanId, userId, input, finalLogEntryIds) {
      return this.updateScan(scanId, userId, {
        status: "confirmed",
        detectedDraftItems: input.items,
        finalLogEntryIds: finalLogEntryIds as AiScanRecord["finalLogEntryIds"],
        mealGroup: input.mealGroup,
        localDate: input.localDate,
      });
    },

    async rejectScan(scanId, userId, reason) {
      return this.updateScan(scanId, userId, {
        status: "rejected",
        errorMessage: reason,
      });
    },
    entitlements,
  };
}

export function createAiScanStoreFromEnv(): AiScanStore {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return createMemoryAiScanStore();
  }
  return createDrizzleAiScanStore(createDb(connectionString));
}
