import { describe, expect, test } from "bun:test";
import {
  AI_SCAN_IMAGE_TTL_MS,
  computeImageExpiry,
  createMemoryBlobStore,
  validateBlobConfig,
} from "./storage";

describe("@diet-app/service-ai blob storage", () => {
  test("creates upload target with expiration metadata", async () => {
    const store = createMemoryBlobStore();
    const before = Date.now();
    const target = await store.createUploadTarget({
      scanId: "scan-1",
      userId: "user-1",
      contentType: "image/jpeg",
      byteSize: 1024,
    });

    expect(target.imageRef.blobPath).toContain("ai-scans/user-1/scan-1");
    expect(Date.parse(target.imageRef.expiresAt)).toBeGreaterThan(before);
    expect(Date.parse(target.imageRef.expiresAt)).toBeLessThanOrEqual(
      before + AI_SCAN_IMAGE_TTL_MS + 1000,
    );
    expect(target.uploadUrl).toContain("blob.test");
  });

  test("deletes stored blob reference", async () => {
    const store = createMemoryBlobStore();
    const target = await store.createUploadTarget({
      scanId: "scan-2",
      userId: "user-1",
      contentType: "image/jpeg",
      byteSize: 512,
    });
    await store.deleteImage(target.imageRef);
    const expired = await store.listExpired(new Date(Date.now() + AI_SCAN_IMAGE_TTL_MS).toISOString());
    expect(expired.find((item) => item.blobPath === target.imageRef.blobPath)).toBeUndefined();
  });

  test("validateBlobConfig allows dev without token", () => {
    const previous = process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    process.env.NODE_ENV = "test";
    expect(validateBlobConfig().ok).toBe(true);
    if (previous) process.env.BLOB_READ_WRITE_TOKEN = previous;
  });

  test("computeImageExpiry uses TTL window", () => {
    const from = new Date("2026-06-30T12:00:00.000Z");
    const expiresAt = computeImageExpiry(from);
    expect(expiresAt).toBe("2026-06-30T13:00:00.000Z");
  });
});
