"use server";

import { createHash } from "crypto";
import { addMinutes, differenceInHours, parseISO } from "date-fns";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireStudioMember, requireUser } from "@/lib/auth";
import { createBookingCheckoutSession } from "@/lib/stripe/checkout";
import {
  getAvailableDates as engineGetAvailableDates,
  getAvailableTimeSlots as engineGetAvailableTimeSlots,
  previewBookingPricing,
  computeServiceTotals,
} from "@/features/bookings/availability";
import {
  availableDatesInputSchema,
  availableSlotsInputSchema,
  cancelAppointmentSchema,
  createHoldInputSchema,
  appointmentIdSchema,
  rebookAppointmentSchema,
  rescheduleAppointmentSchema,
} from "@/features/bookings/schemas";
import {
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingCreated,
  notifyBookingRescheduled,
} from "@/features/notifications/service";
import type { Json } from "@/types/database";
import type { AppointmentStatus } from "@/types/domain";
import { rel } from "@/lib/supabase/rel";

const HOLD_MINUTES = 10;

async function claimIdempotency(key: string, scope: string, requestHash: string) {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("idempotency_keys")
    .select("*")
    .eq("key", `${scope}:${key}`)
    .maybeSingle();

  if (existing) {
    if (existing.request_hash !== requestHash) {
      throw new Error("Idempotency key reused with different payload");
    }
    return { replay: true as const, response: existing.response as Json };
  }

  const { error } = await admin.from("idempotency_keys").insert({
    key: `${scope}:${key}`,
    scope,
    request_hash: requestHash,
    response: {},
    expires_at: addMinutes(new Date(), 60).toISOString(),
  });

  if (error) {
    const { data: again } = await admin
      .from("idempotency_keys")
      .select("*")
      .eq("key", `${scope}:${key}`)
      .maybeSingle();
    if (again) {
      return { replay: true as const, response: again.response as Json };
    }
    throw new Error(error.message);
  }

  return { replay: false as const };
}

async function storeIdempotencyResponse(
  key: string,
  scope: string,
  response: Json,
) {
  const admin = createAdminClient();
  await admin
    .from("idempotency_keys")
    .update({ response })
    .eq("key", `${scope}:${key}`);
}

function hashPayload(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function resolveOrCreateClient(params: {
  name: string;
  email: string;
  phone?: string | null;
  userId?: string | null;
  studioId: string;
}) {
  const admin = createAdminClient();
  let clientProfileId: string | null = null;

  if (params.userId) {
    const { data } = await admin
      .from("client_profiles")
      .select("id")
      .eq("user_id", params.userId)
      .is("deleted_at", null)
      .maybeSingle();
    clientProfileId = data?.id ?? null;
  }

  if (!clientProfileId) {
    const { data } = await admin
      .from("client_profiles")
      .select("id")
      .eq("email", params.email)
      .is("deleted_at", null)
      .maybeSingle();
    clientProfileId = data?.id ?? null;
  }

  if (clientProfileId) {
    await admin
      .from("client_profiles")
      .update({
        full_name: params.name,
        phone: params.phone || null,
        user_id: params.userId ?? undefined,
      })
      .eq("id", clientProfileId);
  } else {
    const { data, error } = await admin
      .from("client_profiles")
      .insert({
        user_id: params.userId ?? null,
        full_name: params.name,
        email: params.email,
        phone: params.phone || null,
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Client create failed");
    clientProfileId = data.id;
  }

  await admin.from("studio_clients").upsert(
    {
      studio_id: params.studioId,
      client_profile_id: clientProfileId,
    },
    { onConflict: "studio_id,client_profile_id" },
  );

  return clientProfileId;
}

async function loadAppointmentBundle(appointmentId: string) {
  const admin = createAdminClient();
  const { data: appointment, error } = await admin
    .from("appointments")
    .select(
      "*, client_profiles(*), staff_profiles(display_name), appointment_services(*)",
    )
    .eq("id", appointmentId)
    .maybeSingle();
  if (error || !appointment) throw new Error("Appointment not found");

  const { data: studio } = await admin
    .from("studios")
    .select("*")
    .eq("id", appointment.studio_id)
    .single();

  return { ...appointment, studio };
}

async function transitionStatus(params: {
  appointmentId: string;
  to: AppointmentStatus;
  changedBy?: string | null;
  reason?: string;
  studioId?: string;
}) {
  const admin = createAdminClient();
  const { data: current } = await admin
    .from("appointments")
    .select("status")
    .eq("id", params.appointmentId)
    .single();

  const query = admin
    .from("appointments")
    .update({ status: params.to })
    .eq("id", params.appointmentId);

  if (params.studioId) query.eq("studio_id", params.studioId);

  const { data, error } = await query.select("*").single();
  if (error || !data) throw new Error(error?.message ?? "Status update failed");

  await admin.from("appointment_status_history").insert({
    appointment_id: params.appointmentId,
    from_status: current?.status ?? null,
    to_status: params.to,
    changed_by: params.changedBy ?? null,
    reason: params.reason ?? null,
  });

  return data;
}

export async function getAvailableDates(input: unknown) {
  const parsed = availableDatesInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const dates = await engineGetAvailableDates({
      studioId: parsed.data.studio_id,
      locationId: parsed.data.location_id,
      serviceIds: parsed.data.service_ids,
      addonIds: parsed.data.addon_ids,
      staffProfileId: parsed.data.staff_profile_id,
      slotMinutes: parsed.data.slot_minutes,
    });
    return { data: dates };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Availability failed" };
  }
}

export async function getAvailableTimeSlots(input: unknown) {
  const parsed = availableSlotsInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const slots = await engineGetAvailableTimeSlots({
      studioId: parsed.data.studio_id,
      locationId: parsed.data.location_id,
      serviceIds: parsed.data.service_ids,
      addonIds: parsed.data.addon_ids,
      staffProfileId: parsed.data.staff_profile_id,
      slotMinutes: parsed.data.slot_minutes,
      date: parsed.data.date,
    });
    return { data: slots };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Slots failed" };
  }
}

export async function getBookingPricing(input: unknown) {
  const parsed = availableDatesInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const pricing = await previewBookingPricing({
      studioId: parsed.data.studio_id,
      locationId: parsed.data.location_id,
      serviceIds: parsed.data.service_ids,
      addonIds: parsed.data.addon_ids,
      staffProfileId: parsed.data.staff_profile_id,
    });
    return { data: pricing };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Pricing failed" };
  }
}

export async function createBookingHold(input: unknown) {
  const parsed = createHoldInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid hold" };
  }

  const payload = parsed.data;
  const requestHash = hashPayload(payload);
  const scope = "create_booking_hold";

  try {
    const claimed = await claimIdempotency(
      payload.idempotency_key,
      scope,
      requestHash,
    );
    if (claimed.replay) {
      return { data: claimed.response };
    }

    const session = await requireUser().catch(() => null);
    const admin = createAdminClient();

    const { data: studio } = await admin
      .from("studios")
      .select("*")
      .eq("id", payload.studio_id)
      .eq("is_published", true)
      .is("deleted_at", null)
      .maybeSingle();
    if (!studio) return { error: "Studio not found" };

    const [{ data: services }, { data: addons }] = await Promise.all([
      admin
        .from("services")
        .select("*")
        .eq("studio_id", studio.id)
        .in("id", payload.service_ids)
        .eq("is_active", true)
        .is("deleted_at", null),
      payload.addon_ids.length
        ? admin
            .from("service_addons")
            .select("*")
            .eq("studio_id", studio.id)
            .in("id", payload.addon_ids)
            .eq("is_active", true)
        : Promise.resolve({ data: [] }),
    ]);

    if (!services?.length || services.length !== payload.service_ids.length) {
      return { error: "Services unavailable" };
    }

    const totals = computeServiceTotals({
      services,
      addons: addons ?? [],
    });

    const depositCents =
      totals.deposit > 0
        ? totals.deposit
        : studio.deposit_required
          ? Math.round((totals.subtotal * studio.deposit_bps) / 10_000)
          : 0;

    // Resolve staff: use provided or pick from availability for this start
    let staffProfileId = payload.staff_profile_id ?? null;
    if (!staffProfileId) {
      const date = payload.starts_at.slice(0, 10);
      const slots = await engineGetAvailableTimeSlots({
        studioId: studio.id,
        locationId: payload.location_id,
        serviceIds: payload.service_ids,
        addonIds: payload.addon_ids,
        date,
      });
      const match = slots.find((s) => s.startsAt === payload.starts_at);
      if (!match) return { error: "Selected time is no longer available" };
      staffProfileId = match.staffProfileId;
    }

    const startsAt = parseISO(payload.starts_at);
    const endsAt = addMinutes(startsAt, totals.duration);

    const { data: available } = await admin.rpc("check_appointment_availability", {
      p_staff_profile_id: staffProfileId,
      p_starts_at: startsAt.toISOString(),
      p_ends_at: endsAt.toISOString(),
      p_buffer_before_minutes: totals.bufferBefore,
      p_buffer_after_minutes: totals.bufferAfter,
    });

    if (!available) {
      return { error: "Selected time is no longer available" };
    }

    const clientProfileId = await resolveOrCreateClient({
      name: payload.client_name,
      email: payload.client_email,
      phone: payload.client_phone,
      userId: session?.user.id,
      studioId: studio.id,
    });

    const { data: appointment, error: reserveError } = await admin.rpc(
      "reserve_appointment_time",
      {
        p_studio_id: studio.id,
        p_client_profile_id: clientProfileId,
        p_staff_profile_id: staffProfileId,
        p_starts_at: startsAt.toISOString(),
        p_ends_at: endsAt.toISOString(),
        p_timezone: studio.timezone,
        p_buffer_before_minutes: totals.bufferBefore,
        p_buffer_after_minutes: totals.bufferAfter,
        p_deposit_cents: depositCents,
        p_hold_minutes: HOLD_MINUTES,
        p_created_by: session?.user.id ?? null,
        p_location_id: payload.location_id ?? null,
      },
    );

    if (reserveError || !appointment) {
      return {
        error: reserveError?.message ?? "Failed to reserve appointment",
      };
    }

    if (payload.notes) {
      await admin
        .from("appointments")
        .update({ notes_client: payload.notes })
        .eq("id", appointment.id);
    }

    // Price snapshots
    for (const service of services) {
      const { data: line } = await admin
        .from("appointment_services")
        .insert({
          appointment_id: appointment.id,
          service_id: service.id,
          service_name: service.name,
          duration_minutes: service.duration_minutes,
          unit_price_cents: service.price_cents,
          quantity: 1,
          line_total_cents: service.price_cents,
          currency: service.currency,
        })
        .select("id")
        .single();

      const serviceAddons = (addons ?? []).filter(
        (a) => !a.service_id || a.service_id === service.id,
      );
      if (line && serviceAddons.length) {
        await admin.from("appointment_service_addons").insert(
          serviceAddons.map((a) => ({
            appointment_service_id: line.id,
            service_addon_id: a.id,
            addon_name: a.name,
            unit_price_cents: a.price_cents,
            duration_minutes: a.duration_minutes,
            quantity: 1,
            line_total_cents: a.price_cents,
          })),
        );
      }
    }

    // Orphan addons (studio-level)
    const orphanAddons = (addons ?? []).filter(
      (a) =>
        !a.service_id ||
        !payload.service_ids.includes(a.service_id),
    );
    if (orphanAddons.length && services[0]) {
      const { data: firstLine } = await admin
        .from("appointment_services")
        .select("id")
        .eq("appointment_id", appointment.id)
        .limit(1)
        .maybeSingle();
      if (firstLine) {
        await admin.from("appointment_service_addons").insert(
          orphanAddons.map((a) => ({
            appointment_service_id: firstLine.id,
            service_addon_id: a.id,
            addon_name: a.name,
            unit_price_cents: a.price_cents,
            duration_minutes: a.duration_minutes,
            quantity: 1,
            line_total_cents: a.price_cents,
          })),
        );
      }
    }

    await admin.rpc("apply_appointment_totals", {
      p_appointment_id: appointment.id,
    });

    const chargeCents = depositCents > 0 ? depositCents : totals.subtotal;
    let checkoutUrl: string | null = null;

    if (chargeCents > 0) {
      try {
        const { session: checkout } = await createBookingCheckoutSession({
          studioId: studio.id,
          appointmentId: appointment.id,
          clientId: clientProfileId,
          amountCents: chargeCents,
          currency: services[0].currency,
          productName: `${services.map((s) => s.name).join(" + ")} at ${studio.name}`,
          customerEmail: payload.client_email,
          successPath: `/book/${studio.slug}/success`,
          cancelPath: `/book/${studio.slug}?canceled=1`,
        });
        checkoutUrl = checkout.url;
      } catch (err) {
        await admin.rpc("release_booking_hold", {
          p_appointment_id: appointment.id,
          p_released_by: session?.user.id ?? null,
          p_reason: "checkout_failed",
        });
        return {
          error: err instanceof Error ? err.message : "Checkout failed",
        };
      }
    } else {
      // No payment required — confirm server-side only
      await confirmAppointment({
        appointment_id: appointment.id,
        _internal: true,
      });
    }

    await notifyBookingCreated({
      toEmail: payload.client_email,
      toPhone: payload.client_phone,
      studioName: studio.name,
      serviceName: services.map((s) => s.name).join(", "),
      startsAt: appointment.starts_at,
      timezone: studio.timezone,
      studioId: studio.id,
    });

    const response = {
      appointmentId: appointment.id,
      holdExpiresAt: appointment.hold_expires_at,
      checkoutUrl,
      status: appointment.status,
      depositCents,
      totalCents: totals.subtotal,
    };

    await storeIdempotencyResponse(
      payload.idempotency_key,
      scope,
      response as unknown as Json,
    );

    return { data: response };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Hold failed" };
  }
}

export async function releaseBookingHold(input: unknown) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };

  const admin = createAdminClient();
  const session = await requireUser().catch(() => null);

  const { data, error } = await admin.rpc("release_booking_hold", {
    p_appointment_id: parsed.data.appointment_id,
    p_released_by: session?.user.id ?? null,
    p_reason: "client_released",
  });

  if (error) return { error: error.message };
  return { data };
}

/**
 * Confirm appointment — NEVER call this from a client-only Stripe success page.
 * Use webhooks or trusted server paths only.
 */
export async function confirmAppointment(input: {
  appointment_id: string;
  _internal?: boolean;
  changed_by?: string | null;
}) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };

  // Public callers must be studio members; internal/webhook bypasses
  if (!input._internal) {
    const appt = await loadAppointmentBundle(parsed.data.appointment_id);
    await requireStudioMember(appt.studio_id, ["owner", "admin", "staff"]);
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("confirm_appointment_payment", {
    p_appointment_id: parsed.data.appointment_id,
    p_changed_by: input.changed_by ?? null,
    p_reason: input._internal ? "server_confirmed" : "staff_confirmed",
  });

  if (error) return { error: error.message };

  try {
    const bundle = await loadAppointmentBundle(parsed.data.appointment_id);
    const studio = bundle.studio as {
      name: string;
      email: string | null;
      timezone: string;
    } | null;
    const client = rel<{
      email: string | null;
      phone: string | null;
    } | null>(bundle.client_profiles);
    const lines = rel<{ service_name: string }[] | null>(
      bundle.appointment_services,
    );

    if (client?.email && studio) {
      await notifyBookingConfirmed({
        toEmail: client.email,
        toPhone: client.phone,
        studioName: studio.name,
        serviceName: lines?.map((l) => l.service_name).join(", ") ?? "Appointment",
        startsAt: bundle.starts_at,
        timezone: studio.timezone,
        studioId: bundle.studio_id,
        businessEmail: studio.email,
      });
    }
  } catch (err) {
    console.error("confirm notify failed", err);
  }

  return { data };
}

export async function createAppointment(input: unknown) {
  // Studio-side create = hold without requiring public checkout when deposit is 0
  return createBookingHold(input);
}

export async function previewCancellation(input: unknown) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };

  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const studio = appt.studio!;

  const hoursUntil = differenceInHours(parseISO(appt.starts_at), new Date());
  const withinWindow = hoursUntil < studio.cancellation_window_hours;
  const feeCents = withinWindow
    ? Math.round(((appt.total_cents || 0) * studio.cancellation_fee_bps) / 10_000)
    : 0;
  const paid = appt.amount_paid_cents || 0;
  const refundCents = Math.max(0, paid - feeCents);

  return {
    data: {
      feeCents,
      refundCents,
      amountPaidCents: paid,
      withinWindow,
      cancellationWindowHours: studio.cancellation_window_hours,
      startsAt: appt.starts_at,
    },
  };
}

export async function cancelAppointment(input: unknown) {
  const parsed = cancelAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid cancel" };
  }

  const admin = createAdminClient();
  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const session = await requireUser().catch(() => null);

  if (parsed.data.actor === "business") {
    await requireStudioMember(appt.studio_id, ["owner", "admin", "staff"]);
  } else if (session) {
    const client = rel<{ user_id: string | null } | null>(appt.client_profiles);
    if (client?.user_id && client.user_id !== session.user.id) {
      return { error: "Not allowed to cancel this appointment" };
    }
  }

  const preview = await previewCancellation({
    appointment_id: parsed.data.appointment_id,
  });
  if ("error" in preview && preview.error) return preview;
  const fees = preview.data!;

  const feeCents = parsed.data.waive_fee ? 0 : fees.feeCents;
  const status: AppointmentStatus =
    parsed.data.actor === "business"
      ? "cancelled_by_business"
      : "cancelled_by_client";

  if (appt.hold_status === "active") {
    await admin.rpc("release_booking_hold", {
      p_appointment_id: appt.id,
      p_released_by: session?.user.id ?? null,
      p_reason: parsed.data.reason,
    });
  } else {
    await transitionStatus({
      appointmentId: appt.id,
      to: status,
      changedBy: session?.user.id,
      reason: parsed.data.reason,
    });
  }

  await admin.from("appointment_cancellations").upsert(
    {
      appointment_id: appt.id,
      cancelled_by: session?.user.id ?? null,
      cancelled_by_role:
        parsed.data.actor === "business" ? "business_owner" : "client",
      reason: parsed.data.reason,
      fee_cents: feeCents,
      fee_waived: Boolean(parsed.data.waive_fee),
    },
    { onConflict: "appointment_id" },
  );

  const studio = appt.studio!;
  const client = rel<{
    email: string | null;
    phone: string | null;
  } | null>(appt.client_profiles);
  const lines = rel<{ service_name: string }[] | null>(
    appt.appointment_services,
  );

  if (client?.email) {
    await notifyBookingCancelled({
      toEmail: client.email,
      toPhone: client.phone,
      studioName: studio.name,
      serviceName: lines?.map((l) => l.service_name).join(", ") ?? "Appointment",
      startsAt: appt.starts_at,
      timezone: studio.timezone,
      studioId: appt.studio_id,
      businessEmail: studio.email,
      feeCents,
      refundCents: fees.refundCents,
      reason: parsed.data.reason,
    });
  }

  return {
    data: {
      status,
      feeCents,
      refundCents: Math.max(0, fees.amountPaidCents - feeCents),
    },
  };
}

export async function rescheduleAppointment(input: unknown) {
  const parsed = rescheduleAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid reschedule" };
  }

  const session = await requireUser();
  const admin = createAdminClient();
  const appt = await loadAppointmentBundle(parsed.data.appointment_id);

  // Client or studio member
  const client = rel<{ user_id: string | null } | null>(appt.client_profiles);
  const isClient = client?.user_id === session.user.id;
  if (!isClient) {
    await requireStudioMember(appt.studio_id, ["owner", "admin", "staff"]);
  }

  const lines =
    rel<
      | { service_id: string | null; duration_minutes: number }[]
      | null
    >(appt.appointment_services) ?? [];
  const serviceIds = lines
    .map((l) => l.service_id)
    .filter((id): id is string => Boolean(id));

  const duration = lines.reduce((sum, l) => sum + l.duration_minutes, 0);
  const staffId = parsed.data.staff_profile_id ?? appt.staff_profile_id;
  const startsAt = parseISO(parsed.data.starts_at);
  const endsAt = addMinutes(startsAt, duration || 30);

  const { data: available } = await admin.rpc("check_appointment_availability", {
    p_staff_profile_id: staffId,
    p_starts_at: startsAt.toISOString(),
    p_ends_at: endsAt.toISOString(),
    p_buffer_before_minutes: appt.buffer_before_minutes,
    p_buffer_after_minutes: appt.buffer_after_minutes,
    p_exclude_appointment_id: appt.id,
  });

  if (!available) {
    return { error: "Selected time is not available" };
  }

  // Record request + apply immediately for staff/owner; clients create request
  await admin.from("appointment_reschedule_requests").insert({
    appointment_id: appt.id,
    requested_by: session.user.id,
    proposed_starts_at: startsAt.toISOString(),
    proposed_ends_at: endsAt.toISOString(),
    proposed_staff_profile_id: staffId,
    status: "approved",
    resolved_by: session.user.id,
    resolved_at: new Date().toISOString(),
    resolution_note: parsed.data.reason ?? "rescheduled",
  });

  const { data: updated, error } = await admin
    .from("appointments")
    .update({
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      staff_profile_id: staffId,
    })
    .eq("id", appt.id)
    .select("*")
    .single();

  if (error || !updated) return { error: error?.message ?? "Reschedule failed" };

  await admin.from("appointment_status_history").insert({
    appointment_id: appt.id,
    from_status: appt.status,
    to_status: appt.status,
    changed_by: session.user.id,
    reason: `rescheduled_to_${startsAt.toISOString()}`,
  });

  const studio = appt.studio!;
  const clientRow = rel<{
    email: string | null;
    phone: string | null;
  } | null>(appt.client_profiles);
  const serviceLines = rel<{ service_name: string }[] | null>(
    appt.appointment_services,
  );

  if (clientRow?.email) {
    await notifyBookingRescheduled({
      toEmail: clientRow.email,
      toPhone: clientRow.phone,
      studioName: studio.name,
      serviceName:
        serviceLines?.map((l) => l.service_name).join(", ") ?? "Appointment",
      startsAt: updated.starts_at,
      timezone: studio.timezone,
      studioId: appt.studio_id,
      businessEmail: studio.email,
    });
  }

  void serviceIds;
  return { data: updated };
}

export async function checkInAppointment(input: unknown) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };
  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const session = await requireStudioMember(appt.studio_id, [
    "owner",
    "admin",
    "staff",
  ]);
  if (!["confirmed", "awaiting_deposit"].includes(appt.status)) {
    return { error: "Appointment cannot be checked in from current status" };
  }
  const data = await transitionStatus({
    appointmentId: appt.id,
    to: "checked_in",
    changedBy: session.user.id,
    reason: "checked_in",
  });
  return { data };
}

export async function startAppointment(input: unknown) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };
  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const session = await requireStudioMember(appt.studio_id, [
    "owner",
    "admin",
    "staff",
  ]);
  if (!["checked_in", "confirmed"].includes(appt.status)) {
    return { error: "Appointment cannot be started from current status" };
  }
  const data = await transitionStatus({
    appointmentId: appt.id,
    to: "in_progress",
    changedBy: session.user.id,
    reason: "started",
  });
  return { data };
}

export async function completeAppointment(input: unknown) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };
  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const session = await requireStudioMember(appt.studio_id, [
    "owner",
    "admin",
    "staff",
  ]);
  if (!["in_progress", "checked_in", "confirmed"].includes(appt.status)) {
    return { error: "Appointment cannot be completed from current status" };
  }
  const data = await transitionStatus({
    appointmentId: appt.id,
    to: "completed",
    changedBy: session.user.id,
    reason: "completed",
  });
  return { data };
}

export async function markNoShow(input: unknown) {
  const parsed = appointmentIdSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid appointment" };
  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const session = await requireStudioMember(appt.studio_id, [
    "owner",
    "admin",
    "staff",
  ]);
  const data = await transitionStatus({
    appointmentId: appt.id,
    to: "no_show",
    changedBy: session.user.id,
    reason: "no_show",
  });
  return { data };
}

export async function rebookAppointment(input: unknown) {
  const parsed = rebookAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid rebook" };
  }

  const appt = await loadAppointmentBundle(parsed.data.appointment_id);
  const client = rel<{
    full_name: string;
    email: string | null;
    phone: string | null;
  } | null>(appt.client_profiles);

  if (!client?.email) return { error: "Client email required to rebook" };

  const lines =
    rel<{ service_id: string | null }[] | null>(appt.appointment_services) ??
    [];
  const serviceIds =
    parsed.data.service_ids ??
    lines.map((l) => l.service_id).filter((id): id is string => Boolean(id));

  return createBookingHold({
    studio_id: appt.studio_id,
    location_id: appt.location_id,
    service_ids: serviceIds,
    addon_ids: parsed.data.addon_ids ?? [],
    staff_profile_id: parsed.data.staff_profile_id ?? appt.staff_profile_id,
    starts_at: parsed.data.starts_at,
    client_name: client.full_name,
    client_email: client.email,
    client_phone: client.phone ?? undefined,
    notes: `Rebook of ${appt.id}`,
    idempotency_key: parsed.data.idempotency_key,
  });
}

/** Expire stale holds — call from cron / service role */
export async function expireBookingHolds() {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("mark_expired_booking_holds", {
    p_limit: 500,
  });
  if (error) return { error: error.message };
  return { data: data ?? 0 };
}

// Back-compat wrappers used by older UI
export async function createPublicBooking(input: unknown) {
  // Map legacy wizard shape
  const legacy = input as {
    studio_slug?: string;
    service_id?: string;
    staff_member_id?: string;
    starts_at?: string;
    client_name?: string;
    client_email?: string;
    client_phone?: string;
    notes?: string;
  };

  if (legacy.studio_slug && legacy.service_id) {
    const admin = createAdminClient();
    const { data: studio } = await admin
      .from("studios")
      .select("id")
      .eq("slug", legacy.studio_slug)
      .maybeSingle();
    if (!studio) return { error: "Studio not found" };

    const result = await createBookingHold({
      studio_id: studio.id,
      service_ids: [legacy.service_id],
      addon_ids: [],
      staff_profile_id: legacy.staff_member_id ?? null,
      starts_at: legacy.starts_at,
      client_name: legacy.client_name,
      client_email: legacy.client_email,
      client_phone: legacy.client_phone,
      notes: legacy.notes,
      idempotency_key: `legacy_${legacy.client_email}_${legacy.starts_at}_${legacy.service_id}`,
    });

    if (result.error) return result;
    const data = result.data as { checkoutUrl?: string | null };
    return { checkoutUrl: data?.checkoutUrl };
  }

  return createBookingHold(input);
}

export async function updateAppointmentStatus(input: unknown) {
  const { updateAppointmentStatusSchema } = await import("@/schemas");
  const parsed = updateAppointmentStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid status" };
  }

  await requireStudioMember(parsed.data.studio_id, ["owner", "admin", "staff"]);
  const session = await requireUser();

  try {
    const data = await transitionStatus({
      appointmentId: parsed.data.appointment_id,
      to: parsed.data.status,
      changedBy: session.user.id,
      reason: "manual_status_update",
      studioId: parsed.data.studio_id,
    });
    return { success: true, data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Update failed" };
  }
}

export async function publishStudio(studioId: string, isPublished: boolean) {
  await requireStudioMember(studioId, ["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("studios")
    .update({ is_published: isPublished })
    .eq("id", studioId);
  if (error) return { error: error.message };
  return { success: true };
}
