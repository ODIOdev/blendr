import {
  jsonError,
  jsonOk,
  requireApiUser,
} from "@/lib/stripe/api";
import { createBillingPortalSession } from "@/lib/stripe/payments";

export async function POST() {
  const user = await requireApiUser();
  if (!user?.email) return jsonError("Unauthorized", 401);

  try {
    const result = await createBillingPortalSession({
      profileId: user.id,
      email: user.email,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Portal session failed",
      500,
    );
  }
}
