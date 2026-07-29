"use server";

import { requireStudioMember, requireRole } from "@/lib/auth";
import {
  createConnectOnboardingLink,
  ensureConnectAccount,
} from "@/lib/stripe/connect";
import { createTipCheckoutSession } from "@/lib/stripe/checkout";
import { createAdminClient } from "@/lib/supabase/admin";
import { tipSchema, platformFeeSchema } from "@/schemas";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { rel } from "@/lib/supabase/rel";

export async function startConnectOnboarding(studioId: string) {
  const session = await requireStudioMember(studioId, ["owner", "admin"]);

  await ensureConnectAccount(
    studioId,
    session.user.email ?? "owner@blendr.app",
  );

  const url = await createConnectOnboardingLink(studioId);
  return { url };
}

export async function createTipCheckout(input: unknown) {
  const session = await requireUser();
  const parsed = tipSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid tip" };
  }

  const admin = createAdminClient();
  const { data: appointment } = await admin
    .from("appointments")
    .select("*, client_profiles(user_id, email), studios(currency)")
    .eq("id", parsed.data.appointment_id)
    .maybeSingle();

  if (!appointment) {
    return { error: "Appointment not found" };
  }

  const client = rel<{
    user_id: string | null;
    email: string | null;
  } | null>(appointment.client_profiles);

  if (client?.user_id && client.user_id !== session.user.id) {
    return { error: "You can only tip your own appointments" };
  }

  try {
    const studio = rel<{ currency?: string } | null>(appointment.studios);
    const { session: checkout } = await createTipCheckoutSession({
      studioId: appointment.studio_id,
      appointmentId: appointment.id,
      amountCents: parsed.data.amount_cents,
      currency: studio?.currency ?? "usd",
      customerEmail: client?.email ?? session.user.email,
    });

    return { checkoutUrl: checkout.url };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to create tip",
    };
  }
}

export async function updatePlatformFees(input: unknown) {
  const session = await requireRole("platform_admin");
  const parsed = platformFeeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid fees" };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("platform_fees")
    .update({
      application_fee_bps: parsed.data.application_fee_bps,
      tip_application_fee_bps: parsed.data.tip_application_fee_bps,
      created_by: session.user.id,
    })
    .eq("is_default", true);

  if (error) return { error: error.message };

  await admin.from("audit_logs").insert({
    actor_id: session.user.id,
    action: "platform_fees.updated",
    entity_type: "platform_fees",
    entity_id: "1",
    metadata: parsed.data,
  });

  revalidatePath("/admin");
  return { success: true };
}
