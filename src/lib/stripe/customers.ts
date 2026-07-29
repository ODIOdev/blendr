import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logPaymentError } from "@/lib/stripe/idempotency";

export async function ensureStripeCustomer(params: {
  email: string;
  profileId?: string | null;
  clientProfileId?: string | null;
  name?: string | null;
}) {
  const admin = createAdminClient();
  const stripe = getStripe();

  if (params.profileId) {
    const { data: existing } = await admin
      .from("payment_customers")
      .select("*")
      .eq("profile_id", params.profileId)
      .maybeSingle();
    if (existing) return existing;
  }

  if (params.clientProfileId) {
    const { data: existing } = await admin
      .from("payment_customers")
      .select("*")
      .eq("client_profile_id", params.clientProfileId)
      .maybeSingle();
    if (existing) return existing;
  }

  const { data: byEmail } = await admin
    .from("payment_customers")
    .select("*")
    .eq("email", params.email)
    .maybeSingle();
  if (byEmail) return byEmail;

  try {
    const customer = await stripe.customers.create({
      email: params.email,
      name: params.name || undefined,
      metadata: {
        profile_id: params.profileId ?? "",
        client_profile_id: params.clientProfileId ?? "",
      },
    });

    const { data, error } = await admin
      .from("payment_customers")
      .insert({
        profile_id: params.profileId ?? null,
        client_profile_id: params.clientProfileId ?? null,
        stripe_customer_id: customer.id,
        email: params.email,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to store payment customer");
    }
    return data;
  } catch (err) {
    logPaymentError("ensureStripeCustomer", err, { email: params.email });
    throw err;
  }
}
