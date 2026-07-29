import { NextResponse } from "next/server";
import {
  clientIp,
  rateLimit,
  rateLimitHeaders,
} from "@/lib/security/rate-limit";

/** Apply to sensitive API routes. Returns a Response when limited. */
export function enforceRateLimit(
  request: Request,
  scope: string,
  limit = 30,
  windowMs = 60_000,
): NextResponse | null {
  const result = rateLimit({
    key: `${scope}:${clientIp(request)}`,
    limit,
    windowMs,
  });

  if (!result.success) {
    return NextResponse.json(
      { error: "Too many requests. Try again shortly." },
      { status: 429, headers: rateLimitHeaders(result) },
    );
  }
  return null;
}
