import { NextResponse } from "next/server";
import { expireBookingHolds } from "@/features/bookings/actions";

/**
 * Service-role / cron endpoint to expire booking holds.
 * Protect with CRON_SECRET header in production.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = request.headers.get("authorization");
    if (header !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const result = await expireBookingHolds();
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ expired: result.data });
}

export async function GET(request: Request) {
  return POST(request);
}
