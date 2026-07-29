import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import type { Tables } from "@/types/database";

type ConnectStatus = Tables<"connected_accounts">["status"];

function mapConnectStatus(account: {
  charges_enabled: boolean | null;
  payouts_enabled: boolean | null;
  details_submitted: boolean | null;
  requirements?: { disabled_reason?: string | null } | null;
}): ConnectStatus {
  if (account.requirements?.disabled_reason === "rejected.fraud") {
    return "rejected";
  }
  if (account.charges_enabled && account.payouts_enabled) {
    return "enabled";
  }
  if (account.details_submitted) {
    return "restricted";
  }
  return "pending";
}

export async function ensureConnectAccount(studioId: string, email: string) {
  const admin = createAdminClient();
  const stripe = getStripe();

  const { data: existing } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", studioId)
    .maybeSingle();

  if (existing) {
    return existing;
  }

  const account = await stripe.accounts.create({
    type: "express",
    email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
    metadata: { studio_id: studioId },
  });

  const status = mapConnectStatus(account);

  const { data, error } = await admin
    .from("connected_accounts")
    .insert({
      studio_id: studioId,
      stripe_account_id: account.id,
      status,
      charges_enabled: account.charges_enabled ?? false,
      payouts_enabled: account.payouts_enabled ?? false,
      details_submitted: account.details_submitted ?? false,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to persist Connect account: ${error.message}`);
  }

  return data;
}

export async function createConnectOnboardingLink(studioId: string) {
  const env = getServerEnv();
  const admin = createAdminClient();
  const stripe = getStripe();

  const { data: account, error } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", studioId)
    .maybeSingle();

  if (error || !account) {
    throw new Error("Connect account not found for studio");
  }

  const link = await stripe.accountLinks.create({
    account: account.stripe_account_id,
    refresh_url: `${env.NEXT_PUBLIC_APP_URL}/business/settings?connect=refresh`,
    return_url: `${env.NEXT_PUBLIC_APP_URL}/business/settings?connect=return`,
    type: "account_onboarding",
  });

  return link.url;
}

export async function syncConnectAccount(stripeAccountId: string) {
  const admin = createAdminClient();
  const stripe = getStripe();
  const account = await stripe.accounts.retrieve(stripeAccountId);
  const status = mapConnectStatus(account);

  const { error } = await admin
    .from("connected_accounts")
    .update({
      status,
      charges_enabled: account.charges_enabled ?? false,
      payouts_enabled: account.payouts_enabled ?? false,
      details_submitted: account.details_submitted ?? false,
    })
    .eq("stripe_account_id", stripeAccountId);

  if (error) {
    throw new Error(`Failed to sync Connect account: ${error.message}`);
  }

  return account;
}
