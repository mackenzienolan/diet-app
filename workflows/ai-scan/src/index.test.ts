import { describe, expect, test } from "bun:test";
import type { AiScanRecord } from "@diet-app/domain";
import { aiScanId, userId } from "@diet-app/domain";
import {
  createFailingMockProvider,
  createInvalidMockProvider,
  createMemoryBlobStore,
  createMockMealPhotoProvider,
  validateScanSanity,
} from "@diet-app/service-ai";
import { createWorkflowRequestId, processAiScan, runAiScanWorkflow } from "./index";

const USER = userId("550e8400-e29b-41d4-a716-446655440000");
const SCAN_ID = aiScanId("660e8400-e29b-41d4-a716-446655440001");

function createMemoryScanStore(initial?: Partial<AiScanRecord>) {
  const scans = new Map<string, AiScanRecord>();
  const now = new Date().toISOString();
  const base: AiScanRecord = {
    id: SCAN_ID,
    userId: USER,
    status: "pending",
    detectedDraftItems: [],
    finalLogEntryIds: [],
    createdAt: now,
    updatedAt: now,
    ...initial,
  };
  scans.set(`${USER}:${SCAN_ID}`, base);

  return {
    async getScan(scanId: string, uid: string) {
      return scans.get(`${uid}:${scanId}`) ?? null;
    },
    async updateScan(scanId: string, uid: string, patch: Partial<AiScanRecord>) {
      const key = `${uid}:${scanId}`;
      const current = scans.get(key);
      if (!current) return null;
      const updated = {
        ...current,
        ...patch,
        updatedAt: patch.updatedAt ?? new Date().toISOString(),
      };
      scans.set(key, updated);
      return updated;
    },
  };
}

describe("@diet-app/workflow-ai-scan", () => {
  test("processes scan successfully with mock provider", async () => {
    const blobStore = createMemoryBlobStore();
    const upload = await blobStore.createUploadTarget({
      scanId: SCAN_ID,
      userId: USER,
      contentType: "image/jpeg",
      byteSize: 1000,
    });
    const store = createMemoryScanStore({ imageRef: upload.imageRef });
    const provider = createMockMealPhotoProvider();

    const result = await processAiScan(
      {
        scanId: SCAN_ID,
        userId: USER,
        requestId: createWorkflowRequestId(),
        imageRef: upload.imageRef,
      },
      { store, provider, blobStore },
    );

    expect(result.scan.status).toBe("completed");
    expect(result.scan.detectedDraftItems.length).toBeGreaterThan(0);
    expect(result.idempotent).toBe(false);
  });

  test("marks validation failure", async () => {
    const blobStore = createMemoryBlobStore();
    const upload = await blobStore.createUploadTarget({
      scanId: SCAN_ID,
      userId: USER,
      contentType: "image/jpeg",
      byteSize: 1000,
    });
    const store = createMemoryScanStore({ imageRef: upload.imageRef });
    const provider = createInvalidMockProvider();

    const output = await provider.analyzeMealPhoto({
      imageUrl: upload.imageRef.blobUrl,
      userId: USER,
    });
    expect(validateScanSanity(output.result).ok).toBe(false);

    const result = await processAiScan(
      {
        scanId: SCAN_ID,
        userId: USER,
        requestId: createWorkflowRequestId(),
        imageRef: upload.imageRef,
      },
      { store, provider, blobStore },
    );
    expect(result.scan.status).toBe("failed");
  });

  test("handles provider failure", async () => {
    const blobStore = createMemoryBlobStore();
    const upload = await blobStore.createUploadTarget({
      scanId: SCAN_ID,
      userId: USER,
      contentType: "image/jpeg",
      byteSize: 1000,
    });
    const store = createMemoryScanStore({ imageRef: upload.imageRef });

    const result = await processAiScan(
      {
        scanId: SCAN_ID,
        userId: USER,
        requestId: createWorkflowRequestId(),
        imageRef: upload.imageRef,
      },
      { store, provider: createFailingMockProvider(), blobStore },
    );
    expect(result.scan.status).toBe("failed");
  });

  test("retry is idempotent after completion", async () => {
    const blobStore = createMemoryBlobStore();
    const upload = await blobStore.createUploadTarget({
      scanId: SCAN_ID,
      userId: USER,
      contentType: "image/jpeg",
      byteSize: 1000,
    });
    const store = createMemoryScanStore({ imageRef: upload.imageRef });
    const deps = { store, provider: createMockMealPhotoProvider(), blobStore };
    const input = {
      scanId: SCAN_ID,
      userId: USER,
      requestId: createWorkflowRequestId(),
      imageRef: upload.imageRef,
    };

    const first = await runAiScanWorkflow(input, deps);
    const second = await runAiScanWorkflow(
      { ...input, requestId: createWorkflowRequestId() },
      deps,
    );

    expect(first.status).toBe("completed");
    expect(second.idempotent).toBe(true);
  });
});
