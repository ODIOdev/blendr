/**
 * Simple in-memory sliding-window rate limiter for serverless/edge.
 * For multi-instance production, swap for Redis / Upstash.
 */

type Bucket = { timestamps: number[] };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt: number;
};

export function rateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  const windowStart = now - params.windowMs;
  const existing = buckets.get(params.key) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((t) => t > windowStart);

  if (recent.length >= params.limit) {
    buckets.set(params.key, { timestamps: recent });
    return {
      success: false,
      remaining: 0,
      resetAt: recent[0]! + params.windowMs,
    };
  }

  recent.push(now);
  buckets.set(params.key, { timestamps: recent });
  return {
    success: true,
    remaining: Math.max(0, params.limit - recent.length),
    resetAt: now + params.windowMs,
  };
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function rateLimitHeaders(result: RateLimitResult) {
  return {
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetAt),
  };
}
