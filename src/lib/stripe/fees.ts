import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { applicationFeeAmount } from "@/lib/money";

export async function getPlatformFeeBps(): Promise<{
  application_fee_bps: number;
  tip_application_fee_bps: number;
}> {
  const admin = createAdminClient();
  const env = getServerEnv();

  const { data } = await admin
    .from("platform_fees")
    .select("application_fee_bps, tip_application_fee_bps")
    .eq("is_default", true)
    .maybeSingle();

  return {
    application_fee_bps:
      data?.application_fee_bps ?? env.STRIPE_PLATFORM_FEE_BPS,
    tip_application_fee_bps:
      data?.tip_application_fee_bps ?? env.STRIPE_PLATFORM_FEE_BPS,
  };
}

export { applicationFeeAmount };
