import type { AiScanImageRef } from "@diet-app/domain";

export const AI_SCAN_BLOB_PREFIX = "ai-scans";
export const AI_SCAN_IMAGE_TTL_MS = 60 * 60 * 1000;

export type BlobUploadRequest = {
  scanId: string;
  userId: string;
  contentType: string;
  byteSize: number;
};

export type BlobStore = {
  createUploadTarget: (request: BlobUploadRequest) => Promise<{
    imageRef: AiScanImageRef;
    uploadUrl: string;
    uploadToken?: string;
  }>;
  deleteImage: (imageRef: AiScanImageRef) => Promise<void>;
  listExpired: (before: string) => Promise<AiScanImageRef[]>;
};

export function computeImageExpiry(from = new Date()): string {
  return new Date(from.getTime() + AI_SCAN_IMAGE_TTL_MS).toISOString();
}

export function createMemoryBlobStore(): BlobStore {
  const blobs = new Map<string, AiScanImageRef>();

  return {
    async createUploadTarget(request) {
      const blobPath = `${AI_SCAN_BLOB_PREFIX}/${request.userId}/${request.scanId}`;
      const expiresAt = computeImageExpiry();
      const imageRef: AiScanImageRef = {
        blobPath,
        blobUrl: `https://blob.test/${blobPath}`,
        expiresAt,
      };
      blobs.set(blobPath, imageRef);
      return {
        imageRef,
        uploadUrl: `https://blob.test/upload/${blobPath}?expires=${encodeURIComponent(expiresAt)}`,
        uploadToken: `token-${request.scanId}`,
      };
    },

    async deleteImage(imageRef) {
      blobs.delete(imageRef.blobPath);
    },

    async listExpired(before) {
      const cutoff = Date.parse(before);
      return [...blobs.values()].filter((ref) => Date.parse(ref.expiresAt) <= cutoff);
    },
  };
}

export type VercelBlobConfig = {
  token?: string;
};

export function createVercelBlobStore(config: VercelBlobConfig = {}): BlobStore {
  const token = config.token ?? process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return createMemoryBlobStore();
  }

  return {
    async createUploadTarget(request) {
      const { put } = await import("@vercel/blob");
      const blobPath = `${AI_SCAN_BLOB_PREFIX}/${request.userId}/${request.scanId}`;
      const expiresAt = computeImageExpiry();

      const handle = await put(blobPath, Buffer.from(""), {
        access: "private",
        token,
        addRandomSuffix: false,
        contentType: request.contentType,
      });

      const imageRef: AiScanImageRef = {
        blobPath,
        blobUrl: handle.url,
        expiresAt,
      };

      return {
        imageRef,
        uploadUrl: handle.url,
      };
    },

    async deleteImage(imageRef) {
      const { del } = await import("@vercel/blob");
      await del(imageRef.blobUrl, { token });
    },

    async listExpired(before) {
      return createMemoryBlobStore().listExpired(before);
    },
  };
}

export function validateBlobConfig(): { ok: true } | { ok: false; message: string } {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return { ok: true };
  }
  if (process.env.NODE_ENV === "production") {
    return { ok: false, message: "BLOB_READ_WRITE_TOKEN is required in production" };
  }
  return { ok: true };
}
