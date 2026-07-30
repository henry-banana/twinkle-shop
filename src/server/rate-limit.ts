import { AuthError } from "@/server/auth/service";

type Bucket = { count: number; resetAt: number };
const rateLimitGlobal = globalThis as typeof globalThis & {
  __twinkleRateLimits?: Map<string, Bucket>;
};
const buckets = (rateLimitGlobal.__twinkleRateLimits ??= new Map());

export function requestIdentity(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export function enforceRateLimit(
  key: string,
  maximum: number,
  windowMs: number,
) {
  const now = Date.now();
  if (buckets.size > 5_000)
    for (const [bucketKey, bucket] of buckets)
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  current.count += 1;
  if (current.count > maximum) {
    throw new AuthError(
      "RATE_LIMITED",
      "Bạn thao tác quá nhanh. Vui lòng thử lại sau.",
      429,
    );
  }
}

// This in-memory limiter is intentionally lightweight. It is per serverless instance;
// production can replace it with a shared Redis/DB limiter without changing routes.
