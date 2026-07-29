"use server";

import { createHash, randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser, dashboardForRole } from "@/lib/auth";
import {
  ensureConnectAccount,
  createConnectOnboardingLink,
} from "@/lib/stripe/connect";
import {
  BUSINESS_STEPS,
  CLIENT_STEPS,
  STAFF_STEPS,
  businessAvailabilityStepSchema,
  businessInfoStepSchema,
  businessLocationStepSchema,
  businessOwnerStepSchema,
  businessPaymentsStepSchema,
  businessPublishStepSchema,
  businessServicesStepSchema,
  businessStaffStepSchema,
  businessSubscriptionStepSchema,
  clientInterestsStepSchema,
  clientLocationStepSchema,
  clientNotificationsStepSchema,
  clientPaymentStepSchema,
  clientProfileStepSchema,
  onboardingPathSchema,
  staffHoursStepSchema,
  staffInviteTokenSchema,
  staffProfileStepSchema,
  staffServicesStepSchema,
  type BusinessDraft,
  type ClientDraft,
  type OnboardingDraft,
  type StaffDraft,
} from "@/features/onboarding/schemas";
import type { Json } from "@/types/database";
import type { UserRole } from "@/types/domain";

function asDraft(value: unknown): OnboardingDraft {
  if (value && typeof value === "object") return value as OnboardingDraft;
  return {};
}

function mergeDraft(
  current: OnboardingDraft,
  patch: Record<string, unknown>,
): OnboardingDraft {
  return { ...current, ...patch } as OnboardingDraft;
}

async function loadProfile() {
  const session = await requireUser();
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();

  if (error || !profile) {
    throw new Error(error?.message ?? "Profile not found");
  }

  if (profile.onboarding_completed) {
    redirect(dashboardForRole(profile.primary_role as UserRole));
  }

  return { session, supabase, profile, draft: asDraft(profile.onboarding_draft) };
}

async function saveProgress(params: {
  userId: string;
  path?: "client" | "business" | "staff" | null;
  step: number;
  draft: OnboardingDraft;
  profilePatch?: Record<string, unknown>;
}) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      onboarding_path: params.path ?? undefined,
      onboarding_step: params.step,
      onboarding_draft: params.draft as Json,
      ...params.profilePatch,
    })
    .eq("id", params.userId);

  if (error) return { error: error.message };
  revalidatePath("/onboarding");
  return { success: true as const };
}

export async function selectOnboardingPath(input: unknown) {
  const parsed = onboardingPathSchema.safeParse(input);
  if (!parsed.success) return { error: "Choose a valid account path" };

  const { session, draft } = await loadProfile();
  const nextDraft = mergeDraft(draft, {
    path: parsed.data,
    step: 2,
  });

  const saved = await saveProgress({
    userId: session.user.id,
    path: parsed.data,
    step: 2,
    draft: nextDraft,
  });
  if ("error" in saved && saved.error) return saved;

  redirect(`/onboarding/${parsed.data}`);
}

export async function saveClientStep(input: {
  step: number;
  data: unknown;
}) {
  const { session, draft } = await loadProfile();
  const current = (draft.path === "client" ? draft : { path: "client", step: 2 }) as ClientDraft;

  let next: ClientDraft = { ...current, path: "client" };
  let profilePatch: Record<string, unknown> = {};

  switch (input.step) {
    case 2: {
      const parsed = clientProfileStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid profile" };
      }
      next = { ...next, profile: parsed.data, step: 3 };
      profilePatch = {
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
        avatar_url: parsed.data.avatar_url || null,
        preferred_language: parsed.data.preferred_language,
      };
      break;
    }
    case 3: {
      const parsed = clientLocationStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid location" };
      }
      next = { ...next, location: parsed.data, step: 4 };
      profilePatch = {
        city: parsed.data.city,
        state: parsed.data.state,
        search_radius_miles: parsed.data.search_radius_miles,
      };
      break;
    }
    case 4: {
      const parsed = clientInterestsStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid interests" };
      }
      next = { ...next, interests: parsed.data, step: 5 };
      profilePatch = { service_interests: parsed.data.service_interests };
      break;
    }
    case 5: {
      const parsed = clientNotificationsStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return {
          error: parsed.error.issues[0]?.message ?? "Invalid notifications",
        };
      }
      next = { ...next, notifications: parsed.data, step: 6 };
      profilePatch = {
        notify_email: parsed.data.notify_email,
        notify_sms: parsed.data.notify_sms,
        notify_push: parsed.data.notify_push,
        notify_promotional: parsed.data.notify_promotional,
      };
      break;
    }
    case 6: {
      const parsed = clientPaymentStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid payment step" };
      }
      next = { ...next, payment: parsed.data, step: 7 };
      break;
    }
    default:
      return { error: "Unknown step" };
  }

  const saved = await saveProgress({
    userId: session.user.id,
    path: "client",
    step: next.step,
    draft: next,
    profilePatch,
  });
  if ("error" in saved && saved.error) return saved;

  if (input.step === 6) {
    return completeClientOnboarding();
  }

  return { success: true, step: next.step };
}

async function completeClientOnboarding() {
  const { session, draft } = await loadProfile();
  const clientDraft = draft as ClientDraft;
  const admin = createAdminClient();

  // Role assigned server-side only — never from browser payload
  await admin.from("profiles").update({
    primary_role: "client",
    onboarding_completed: true,
    onboarding_step: CLIENT_STEPS.length,
    full_name: clientDraft.profile?.full_name ?? undefined,
    phone: clientDraft.profile?.phone ?? undefined,
  }).eq("id", session.user.id);

  await admin.from("user_roles").upsert(
    {
      user_id: session.user.id,
      role: "client",
      studio_id: null,
      is_active: true,
    },
    { onConflict: "user_id,role,studio_id" },
  );

  const email = session.user.email ?? null;
  const { data: existing } = await admin
    .from("client_profiles")
    .select("id")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (!existing) {
    await admin.from("client_profiles").insert({
      user_id: session.user.id,
      full_name: clientDraft.profile?.full_name ?? session.profile.full_name ?? "Client",
      email,
      phone: clientDraft.profile?.phone ?? null,
    });
  }

  if (clientDraft.notifications) {
    const prefs = [
      {
        profile_id: session.user.id,
        channel: "email" as const,
        category: "transactional",
        enabled: clientDraft.notifications.notify_email,
      },
      {
        profile_id: session.user.id,
        channel: "sms" as const,
        category: "transactional",
        enabled: clientDraft.notifications.notify_sms,
      },
      {
        profile_id: session.user.id,
        channel: "push" as const,
        category: "transactional",
        enabled: clientDraft.notifications.notify_push,
      },
      {
        profile_id: session.user.id,
        channel: "email" as const,
        category: "promotional",
        enabled: clientDraft.notifications.notify_promotional,
      },
    ];
    await admin.from("notification_preferences").upsert(prefs, {
      onConflict: "profile_id,channel,category",
    });
  }

  redirect("/onboarding/complete");
}

export async function saveBusinessStep(input: { step: number; data: unknown }) {
  const { session, draft } = await loadProfile();
  const current = (
    draft.path === "business" ? draft : { path: "business", step: 2 }
  ) as BusinessDraft;

  let next: BusinessDraft = { ...current, path: "business" };

  switch (input.step) {
    case 2: {
      const parsed = businessOwnerStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid owner info" };
      }
      next = { ...next, owner: parsed.data, step: 3 };
      await saveProgress({
        userId: session.user.id,
        path: "business",
        step: 3,
        draft: next,
        profilePatch: {
          full_name: parsed.data.full_name,
          phone: parsed.data.phone,
          avatar_url: parsed.data.avatar_url || null,
        },
      });
      return { success: true, step: 3 };
    }
    case 3: {
      const parsed = businessInfoStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid business info" };
      }
      next = { ...next, business: parsed.data, step: 4 };
      break;
    }
    case 4: {
      const parsed = businessLocationStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid location" };
      }
      next = { ...next, location: parsed.data, step: 5 };
      break;
    }
    case 5: {
      const parsed = businessServicesStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid services" };
      }
      next = { ...next, services: parsed.data, step: 6 };
      break;
    }
    case 6: {
      const parsed = businessAvailabilityStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid availability" };
      }
      next = { ...next, availability: parsed.data, step: 7 };
      break;
    }
    case 7: {
      const parsed = businessStaffStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid staff step" };
      }
      next = { ...next, staff: parsed.data, step: 8 };
      break;
    }
    case 8: {
      const parsed = businessPaymentsStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid payments" };
      }
      next = { ...next, payments: parsed.data, step: 9 };
      break;
    }
    case 9: {
      const parsed = businessSubscriptionStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid subscription" };
      }
      next = { ...next, subscription: parsed.data, step: 10 };
      break;
    }
    case 10: {
      const parsed = businessPublishStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid publish step" };
      }
      next = { ...next, publish: parsed.data, step: 10 };
      const saved = await saveProgress({
        userId: session.user.id,
        path: "business",
        step: 10,
        draft: next,
      });
      if ("error" in saved && saved.error) return saved;
      return finalizeBusinessOnboarding();
    }
    default:
      return { error: "Unknown step" };
  }

  const saved = await saveProgress({
    userId: session.user.id,
    path: "business",
    step: next.step,
    draft: next,
  });
  if ("error" in saved && saved.error) return saved;
  return { success: true, step: next.step };
}

export async function startBusinessStripeConnect() {
  const { session, draft } = await loadProfile();
  const businessDraft = draft as BusinessDraft;
  const admin = createAdminClient();

  let studioId = businessDraft.studio_id;
  if (!studioId && businessDraft.business) {
    // Ensure draft studio exists early for Connect
    const provisional = await ensureBusinessStudioSkeleton(session.user.id, businessDraft);
    if ("error" in provisional) return provisional;
    studioId = provisional.studioId;
  }

  if (!studioId) {
    return { error: "Complete business information before connecting payments" };
  }

  const email =
    businessDraft.business?.email ??
    session.user.email ??
    "owner@blendr.app";

  try {
    await ensureConnectAccount(studioId, email);
    const url = await createConnectOnboardingLink(studioId);
    const next = {
      ...businessDraft,
      studio_id: studioId,
      payments: {
        ...(businessDraft.payments ?? {
          tips_enabled: true,
          tip_suggestions_cents: [500, 1000, 1500],
          deposit_required: false,
          deposit_bps: 0,
          cancellation_fee_bps: 0,
          cancellation_window_hours: 24,
          connect_started: false,
        }),
        connect_started: true,
      },
    } satisfies BusinessDraft;

    await admin
      .from("profiles")
      .update({ onboarding_draft: next as Json })
      .eq("id", session.user.id);

    return { url };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to start Stripe Connect",
    };
  }
}

async function ensureBusinessStudioSkeleton(
  userId: string,
  draft: BusinessDraft,
): Promise<{ studioId: string } | { error: string }> {
  if (draft.studio_id) return { studioId: draft.studio_id };
  if (!draft.business || !draft.owner) {
    return { error: "Missing business details" };
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("studios")
    .select("id")
    .eq("owner_id", userId)
    .eq("slug", draft.business.slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (existing) return { studioId: existing.id };

  const { data: studio, error } = await admin
    .from("studios")
    .insert({
      owner_id: userId,
      name: draft.business.name,
      slug: draft.business.slug,
      profession: draft.business.profession,
      description: draft.business.description || null,
      phone: draft.business.phone,
      email: draft.business.email,
      website_url: draft.business.website_url || null,
      timezone: draft.location?.timezone ?? "America/New_York",
      offers_mobile_service: draft.location?.offers_mobile_service ?? false,
      social_links: {
        instagram: draft.business.instagram || null,
        tiktok: draft.business.tiktok || null,
      },
      is_published: false,
      created_by: userId,
    })
    .select("id")
    .single();

  if (error || !studio) {
    return { error: error?.message ?? "Failed to create studio" };
  }

  await admin.from("studio_settings").upsert(
    { studio_id: studio.id },
    { onConflict: "studio_id" },
  );

  return { studioId: studio.id };
}

async function finalizeBusinessOnboarding() {
  const { session, draft } = await loadProfile();
  const d = draft as BusinessDraft;

  if (!d.owner || !d.business || !d.location || !d.services || !d.availability) {
    return { error: "Onboarding draft is incomplete" };
  }

  const admin = createAdminClient();
  const skeleton = await ensureBusinessStudioSkeleton(session.user.id, d);
  if ("error" in skeleton) return skeleton;
  const studioId = skeleton.studioId;

  // Apply role server-side only
  await admin
    .from("profiles")
    .update({
      primary_role: "business_owner",
      full_name: d.owner.full_name,
      phone: d.owner.phone,
      avatar_url: d.owner.avatar_url || null,
      onboarding_completed: true,
      onboarding_step: BUSINESS_STEPS.length,
    })
    .eq("id", session.user.id);

  await admin.from("user_roles").upsert(
    {
      user_id: session.user.id,
      role: "business_owner",
      studio_id: null,
      is_active: true,
    },
    { onConflict: "user_id,role,studio_id" },
  );

  const payments = d.payments;
  await admin
    .from("studios")
    .update({
      name: d.business.name,
      profession: d.business.profession,
      description: d.business.description || null,
      phone: d.business.phone,
      email: d.business.email,
      website_url: d.business.website_url || null,
      timezone: d.location.timezone,
      offers_mobile_service: d.location.offers_mobile_service,
      social_links: {
        instagram: d.business.instagram || null,
        tiktok: d.business.tiktok || null,
      },
      deposit_required: payments?.deposit_required ?? false,
      deposit_bps: payments?.deposit_bps ?? 0,
      cancellation_fee_bps: payments?.cancellation_fee_bps ?? 0,
      cancellation_window_hours: payments?.cancellation_window_hours ?? 24,
      is_published: d.publish?.publish ?? false,
      is_accepting_bookings: true,
    })
    .eq("id", studioId);

  await admin.from("studio_locations").delete().eq("studio_id", studioId);
  const { data: location } = await admin
    .from("studio_locations")
    .insert({
      studio_id: studioId,
      name: "Main",
      address_line1: d.location.address_line1,
      address_line2: d.location.address_line2 || null,
      city: d.location.city,
      state: d.location.state,
      postal_code: d.location.postal_code,
      country: "US",
      is_primary: true,
    })
    .select("id")
    .single();

  await admin.from("studio_hours").delete().eq("studio_id", studioId);
  const hourRows = d.availability.weekly_hours.map((h) => ({
    studio_id: studioId,
    location_id: location?.id ?? null,
    day_of_week: h.day_of_week,
    opens_at: h.start_time,
    closes_at: h.end_time,
    is_closed: h.is_closed,
  }));
  if (hourRows.length) {
    await admin.from("studio_hours").insert(hourRows);
  }

  await admin.from("studio_settings").upsert(
    {
      studio_id: studioId,
      booking_lead_time_minutes: d.availability.booking_lead_time_minutes,
      booking_horizon_days: d.availability.booking_horizon_days,
      tip_suggestions_cents: payments?.tip_suggestions_cents ?? [500, 1000, 1500],
    },
    { onConflict: "studio_id" },
  );

  // Services
  for (const svc of d.services.services) {
    let categoryId: string | null = null;
    const { data: cat } = await admin
      .from("service_categories")
      .upsert(
        {
          studio_id: studioId,
          name: svc.category,
        },
        { onConflict: "studio_id,name" },
      )
      .select("id")
      .single();
    categoryId = cat?.id ?? null;

    const { data: created } = await admin
      .from("services")
      .insert({
        studio_id: studioId,
        category_id: categoryId,
        name: svc.name,
        description: svc.description || null,
        duration_minutes: svc.duration_minutes,
        price_cents: svc.price_cents,
        deposit_cents: svc.deposit_cents,
        buffer_before_minutes: svc.buffer_before_minutes,
        buffer_after_minutes: svc.buffer_after_minutes,
        is_active: true,
      })
      .select("id")
      .single();

    if (created && svc.addons?.length) {
      await admin.from("service_addons").insert(
        svc.addons.map((a) => ({
          studio_id: studioId,
          service_id: created.id,
          name: a.name,
          price_cents: a.price_cents,
          duration_minutes: a.duration_minutes,
          is_active: true,
        })),
      );
    }
  }

  // Membership + staff profile for owner
  const { data: membership } = await admin
    .from("studio_members")
    .upsert(
      {
        studio_id: studioId,
        user_id: session.user.id,
        role: "owner",
        status: "active",
        title: "Owner",
        is_bookable: d.staff?.owner_works_alone ?? true,
        joined_at: new Date().toISOString(),
        created_by: session.user.id,
      },
      { onConflict: "studio_id,user_id" },
    )
    .select("*")
    .single();

  if (membership) {
    const { data: staffProfile } = await admin
      .from("staff_profiles")
      .upsert(
        {
          studio_id: studioId,
          user_id: session.user.id,
          studio_member_id: membership.id,
          display_name: d.owner.full_name,
          title: "Owner",
          is_bookable: d.staff?.owner_works_alone ?? true,
        },
        { onConflict: "studio_id,user_id" },
      )
      .select("id")
      .single();

    if (staffProfile) {
      await admin.from("staff_availability").delete().eq("staff_profile_id", staffProfile.id);
      const avail = d.availability.weekly_hours
        .filter((h) => !h.is_closed)
        .map((h) => ({
          staff_profile_id: staffProfile.id,
          day_of_week: h.day_of_week,
          start_time: h.start_time,
          end_time: h.end_time,
        }));
      if (avail.length) await admin.from("staff_availability").insert(avail);

      for (const br of d.availability.breaks) {
        await admin.from("staff_breaks").insert({
          staff_profile_id: staffProfile.id,
          day_of_week: br.day_of_week,
          start_time: br.start_time,
          end_time: br.end_time,
        });
      }

      const { data: services } = await admin
        .from("services")
        .select("id")
        .eq("studio_id", studioId)
        .is("deleted_at", null);
      if (services?.length) {
        await admin.from("staff_services").upsert(
          services.map((s) => ({
            staff_profile_id: staffProfile.id,
            service_id: s.id,
          })),
          { onConflict: "staff_profile_id,service_id" },
        );
      }
    }
  }

  // Staff invites (token stored hashed; raw token returned only at create time in draft)
  if (d.staff && !d.staff.owner_works_alone && d.staff.invites.length) {
    for (const invite of d.staff.invites) {
      const token = randomBytes(24).toString("hex");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await admin.from("staff_invites").insert({
        studio_id: studioId,
        email: invite.email.toLowerCase(),
        role: invite.role,
        token_hash: tokenHash,
        status: "pending",
        invited_by: session.user.id,
        expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
  }

  // Subscription trial
  if (d.subscription) {
    const { data: plan } = await admin
      .from("subscription_plans")
      .select("id")
      .eq("code", d.subscription.plan_code)
      .maybeSingle();
    if (plan) {
      await admin.from("studio_subscriptions").upsert(
        {
          studio_id: studioId,
          plan_id: plan.id,
          status: d.subscription.start_trial ? "trialing" : "active",
          current_period_start: new Date().toISOString(),
          current_period_end: new Date(
            Date.now() + 14 * 24 * 60 * 60 * 1000,
          ).toISOString(),
        },
        { onConflict: "studio_id" },
      );
    }
  }

  try {
    await ensureConnectAccount(
      studioId,
      d.business.email || session.user.email || "owner@blendr.app",
    );
  } catch (err) {
    console.error("Connect bootstrap", err);
  }

  redirect("/onboarding/complete");
}

export async function acceptStaffInvite(input: unknown) {
  const parsed = staffInviteTokenSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid invitation token" };

  const { session, draft } = await loadProfile();
  const admin = createAdminClient();

  const { data: invites, error } = await admin.rpc("lookup_staff_invite", {
    p_token: parsed.data.token,
  });

  if (error) return { error: error.message };
  const invite = Array.isArray(invites) ? invites[0] : invites;
  if (!invite) {
    return { error: "Invitation is invalid, expired, or already used" };
  }

  const userEmail = (session.user.email ?? "").toLowerCase();
  if (userEmail !== invite.email.toLowerCase()) {
    return {
      error: `Sign in with ${invite.email} to accept this invitation`,
    };
  }

  // Prevent joining unauthorized studios — invite is the sole authority
  const { data: membership, error: memberError } = await admin
    .from("studio_members")
    .upsert(
      {
        studio_id: invite.studio_id,
        user_id: session.user.id,
        role: invite.role,
        status: "active",
        title: "Staff",
        is_bookable: true,
        joined_at: new Date().toISOString(),
        created_by: session.user.id,
      },
      { onConflict: "studio_id,user_id" },
    )
    .select("*")
    .single();

  if (memberError || !membership) {
    return { error: memberError?.message ?? "Failed to join studio" };
  }

  await admin
    .from("staff_invites")
    .update({
      status: "accepted",
      accepted_at: new Date().toISOString(),
      accepted_user_id: session.user.id,
    })
    .eq("id", invite.id);

  // Role assigned from invite, not browser
  await admin
    .from("profiles")
    .update({
      primary_role: "staff",
      onboarding_path: "staff",
      onboarding_step: 2,
    })
    .eq("id", session.user.id);

  await admin.from("user_roles").upsert(
    {
      user_id: session.user.id,
      role: "staff",
      studio_id: invite.studio_id,
      is_active: true,
    },
    { onConflict: "user_id,role,studio_id" },
  );

  const { data: staffProfile } = await admin
    .from("staff_profiles")
    .upsert(
      {
        studio_id: invite.studio_id,
        user_id: session.user.id,
        studio_member_id: membership.id,
        display_name: session.profile.full_name ?? session.user.email ?? "Staff",
        is_bookable: true,
      },
      { onConflict: "studio_id,user_id" },
    )
    .select("id")
    .single();

  const next: StaffDraft = {
    path: "staff",
    step: 2,
    invite_token: parsed.data.token,
    invite_id: invite.id,
    studio_id: invite.studio_id,
    studio_name: invite.studio_name,
  };

  await admin
    .from("profiles")
    .update({ onboarding_draft: next as Json })
    .eq("id", session.user.id);

  void staffProfile;
  return { success: true, studioName: invite.studio_name, step: 2 };
}

export async function saveStaffStep(input: { step: number; data: unknown }) {
  const { session, draft } = await loadProfile();
  if (draft.path !== "staff" || !(draft as StaffDraft).studio_id) {
    return { error: "Accept a valid staff invitation first" };
  }

  const current = draft as StaffDraft;
  const admin = createAdminClient();
  let next: StaffDraft = { ...current };

  switch (input.step) {
    case 2: {
      const parsed = staffProfileStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid profile" };
      }
      next = { ...next, profile: parsed.data, step: 3 };
      await admin
        .from("profiles")
        .update({
          full_name: parsed.data.display_name,
          phone: parsed.data.phone || null,
          avatar_url: parsed.data.avatar_url || null,
        })
        .eq("id", session.user.id);
      await admin
        .from("staff_profiles")
        .update({
          display_name: parsed.data.display_name,
          title: parsed.data.title || null,
          bio: parsed.data.bio || null,
          avatar_url: parsed.data.avatar_url || null,
        })
        .eq("studio_id", current.studio_id!)
        .eq("user_id", session.user.id);
      break;
    }
    case 3: {
      const parsed = staffServicesStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid services" };
      }

      // Verify services belong to invited studio
      const { data: validServices } = await admin
        .from("services")
        .select("id")
        .eq("studio_id", current.studio_id!)
        .in("id", parsed.data.service_ids)
        .is("deleted_at", null);

      if (!validServices?.length || validServices.length !== parsed.data.service_ids.length) {
        return { error: "One or more services are not part of this studio" };
      }

      const { data: staffProfile } = await admin
        .from("staff_profiles")
        .select("id")
        .eq("studio_id", current.studio_id!)
        .eq("user_id", session.user.id)
        .single();

      if (!staffProfile) return { error: "Staff profile missing" };

      await admin
        .from("staff_services")
        .delete()
        .eq("staff_profile_id", staffProfile.id);
      await admin.from("staff_services").insert(
        parsed.data.service_ids.map((service_id) => ({
          staff_profile_id: staffProfile.id,
          service_id,
        })),
      );

      next = { ...next, services: parsed.data, step: 4 };
      break;
    }
    case 4: {
      const parsed = staffHoursStepSchema.safeParse(input.data);
      if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? "Invalid hours" };
      }

      const { data: staffProfile } = await admin
        .from("staff_profiles")
        .select("id")
        .eq("studio_id", current.studio_id!)
        .eq("user_id", session.user.id)
        .single();

      if (!staffProfile) return { error: "Staff profile missing" };

      await admin
        .from("staff_availability")
        .delete()
        .eq("staff_profile_id", staffProfile.id);

      const rows = parsed.data.weekly_hours
        .filter((h) => !h.is_closed)
        .map((h) => ({
          staff_profile_id: staffProfile.id,
          day_of_week: h.day_of_week,
          start_time: h.start_time,
          end_time: h.end_time,
        }));
      if (rows.length) await admin.from("staff_availability").insert(rows);

      next = { ...next, hours: parsed.data, step: 5 };

      await admin
        .from("profiles")
        .update({
          primary_role: "staff",
          onboarding_completed: true,
          onboarding_step: STAFF_STEPS.length,
          onboarding_draft: next as Json,
        })
        .eq("id", session.user.id);

      redirect("/onboarding/complete");
    }
    default:
      return { error: "Unknown step" };
  }

  const saved = await saveProgress({
    userId: session.user.id,
    path: "staff",
    step: next.step,
    draft: next,
  });
  if ("error" in saved && saved.error) return saved;
  return { success: true, step: next.step };
}

export async function getOnboardingState() {
  const session = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();

  return {
    profile,
    draft: asDraft(profile?.onboarding_draft),
    user: session.user,
  };
}
