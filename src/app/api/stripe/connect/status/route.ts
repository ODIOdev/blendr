import { jsonError, jsonOk, requireApiStudioMember } from "@/lib/stripe/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { syncConnectAccount } from "@/lib/stripe/connect";

export async function GET(request: Request) {
  const studioId = new URL(request.url).searchParams.get("studio_id");
  if (!studioId) return jsonError("studio_id required");

  const auth = await requireApiStudioMember(studioId, [
    "owner",
    "admin",
    "staff",
  ]);
  if ("error" in auth && auth.error) return auth.error;

  const admin = createAdminClient();
  const { data: account } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", studioId)
    .maybeSingle();

  if (!account) {
    return jsonOk({
      status: "not_started",
      charges_enabled: false,
      payouts_enabled: false,
      details_submitted: false,
    });
  }

  try {
    await syncConnectAccount(account.stripe_account_id);
  } catch {
    // return cached row if Stripe sync fails
  }

  const { data: fresh } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", studioId)
    .maybeSingle();

  return jsonOk({
    status: fresh?.status ?? account.status,
    charges_enabled: fresh?.charges_enabled ?? account.charges_enabled,
    payouts_enabled: fresh?.payouts_enabled ?? account.payouts_enabled,
    details_submitted: fresh?.details_submitted ?? account.details_submitted,
    stripe_account_id: account.stripe_account_id,
  });
}
