import { BARCODE_LOOKUP_RATE_LIMIT } from "./types";

type Bucket = { count: number; resetAt: number };

export function createRateLimiter(options = BARCODE_LOOKUP_RATE_LIMIT) {
  const buckets = new Map<string, Bucket>();

  return {
    allow(key: string): boolean {
      const now = Date.now();
      const bucket = buckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + options.windowMs });
        return true;
      }
      if (bucket.count >= options.maxRequests) {
        return false;
      }
      bucket.count += 1;
      return true;
    },
  };
}
