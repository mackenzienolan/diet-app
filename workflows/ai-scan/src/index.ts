import { randomUUID } from "crypto";
import type {
  AiDetectedFoodDraft,
  AiScanImageRef,
  AiScanRecord,
  AiScanStatus,
} from "@diet-app/domain";
import type { MealPhotoProvider } from "@diet-app/service-ai";
import {
  draftItemsToDomain,
  mergeDraftWithMatches,
  validateScanSanity,
  type BlobStore,
} from "@diet-app/service-ai";

export type FoodSearchMatcher = (
  name: string,
  userId: string,
) => Promise<string | undefined>;

export type AiScanStore = {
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
      >
    > & { updatedAt?: string },
  ) => Promise<AiScanRecord | null>;
};

export type ProcessAiScanInput = {
  scanId: string;
  userId: string;
  requestId: string;
  imageRef: AiScanImageRef;
};

export type ProcessAiScanDeps = {
  store: AiScanStore;
  provider: MealPhotoProvider;
  blobStore: BlobStore;
  matchFood?: FoodSearchMatcher;
};

const TERMINAL_STATUSES = new Set<AiScanStatus>([
  "completed",
  "failed",
  "cancelled",
  "confirmed",
  "rejected",
]);

export async function processAiScan(
  input: ProcessAiScanInput,
  deps: ProcessAiScanDeps,
): Promise<{ scan: AiScanRecord; idempotent: boolean }> {
  const existing = await deps.store.getScan(input.scanId, input.userId);
  if (!existing) {
    throw new Error("Scan not found");
  }

  if (TERMINAL_STATUSES.has(existing.status) && existing.detectedDraftItems.length > 0) {
    return { scan: existing, idempotent: true };
  }

  if (existing.status === "completed" && existing.detectedDraftItems.length === 0) {
    // allow reprocessing empty completed scans
  } else if (existing.status === "completed") {
    return { scan: existing, idempotent: true };
  }

  const now = new Date().toISOString();
  await deps.store.updateScan(input.scanId, input.userId, {
    status: "processing",
    workflowRequestId: input.requestId,
    updatedAt: now,
  });

  try {
    const output = await deps.provider.analyzeMealPhoto({
      imageUrl: input.imageRef.blobUrl,
      userId: input.userId,
      scanId: input.scanId,
    });

    const sanity = validateScanSanity(output.result);
    if (!sanity.ok) {
      const failed = await deps.store.updateScan(input.scanId, input.userId, {
        status: "failed",
        errorMessage: sanity.userMessage,
        updatedAt: new Date().toISOString(),
      });
      await safeDeleteImage(deps.blobStore, input.imageRef);
      return { scan: failed!, idempotent: false };
    }

    const matches = new Map<string, string | undefined>();
    if (deps.matchFood) {
      for (const item of sanity.result.items) {
        const match = await deps.matchFood(item.name, input.userId);
        matches.set(item.name.toLowerCase(), match);
      }
    }

    const merged = mergeDraftWithMatches(sanity.result, matches);
    const draftItems: AiDetectedFoodDraft[] = draftItemsToDomain(merged.items);
    const costMetadata = deps.provider.estimateCost(
      { imageUrl: input.imageRef.blobUrl, userId: input.userId, scanId: input.scanId },
      output,
    );

    const completed = await deps.store.updateScan(input.scanId, input.userId, {
      status: "completed",
      detectedDraftItems: draftItems,
      provider: deps.provider.providerName,
      model: deps.provider.modelName,
      costMetadata,
      errorMessage: undefined,
      updatedAt: new Date().toISOString(),
    });

    await safeDeleteImage(deps.blobStore, input.imageRef);

    return { scan: completed!, idempotent: false };
  } catch (error) {
    const failed = await deps.store.updateScan(input.scanId, input.userId, {
      status: "failed",
      errorMessage: "We could not analyze this photo right now. Try again later.",
      updatedAt: new Date().toISOString(),
    });
    await safeDeleteImage(deps.blobStore, input.imageRef);
    if (process.env.NODE_ENV !== "test") {
      console.error("AI scan processing failed", error);
    }
    return { scan: failed!, idempotent: false };
  }
}

async function safeDeleteImage(blobStore: BlobStore, imageRef: AiScanImageRef) {
  try {
    await blobStore.deleteImage(imageRef);
  } catch {
    // TTL cleanup handles failures
  }
}

export type AiScanWorkflowInput = {
  userId: string;
  requestId: string;
  scanId: string;
  imageRef: AiScanImageRef;
};

export async function runAiScanWorkflow(
  input: AiScanWorkflowInput,
  deps: ProcessAiScanDeps,
) {
  const result = await processAiScan(
    {
      scanId: input.scanId,
      userId: input.userId,
      requestId: input.requestId,
      imageRef: input.imageRef,
    },
    deps,
  );
  return {
    requestId: input.requestId,
    scanId: input.scanId,
    status: result.scan.status,
    idempotent: result.idempotent,
  };
}

export function createWorkflowRequestId(): string {
  return randomUUID();
}
