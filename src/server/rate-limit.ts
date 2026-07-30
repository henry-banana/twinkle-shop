import { AuthError } from "@/server/auth/service";
import { createHash } from "node:crypto";

type Bucket = { count: number; resetAt: number };
const rateLimitGlobal = globalThis as typeof globalThis & {
  __twinkleRateLimits?: Map<string, Bucket>;
};
const buckets = (rateLimitGlobal.__twinkleRateLimits ??= new Map());

export function requestIdentity(request: Request) {
  const address =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  return createHash("sha256").update(address).digest("hex");
}

const policies = {
  login: { maximum: 5, windowMs: 15 * 60_000 },
  register: { maximum: 5, windowMs: 60 * 60_000 },
  orders: { maximum: 5, windowMs: 10 * 60_000 },
} as const;

export function enforceRateLimitPolicy(
  policy: keyof typeof policies,
  identity: string,
) {
  const { maximum, windowMs } = policies[policy];
  enforceRateLimit(`${policy}:${identity}`, maximum, windowMs);
}

export function enforceChatbotRateLimit(request: Request, sessionId: string) {
  enforceRateLimit(
    `chatbot:${requestIdentity(request)}:${sessionId}`,
    30,
    60_000,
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
