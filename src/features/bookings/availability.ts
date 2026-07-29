import {
  addDays,
  addMinutes,
  eachDayOfInterval,
  format,
  isBefore,
  parseISO,
  startOfDay,
} from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { createAdminClient } from "@/lib/supabase/admin";

export type AvailabilityContext = {
  studioId: string;
  locationId?: string | null;
  serviceIds: string[];
  addonIds?: string[];
  staffProfileId?: string | null; // null / undefined = any available
  slotMinutes?: number;
};

export type TimeSlot = {
  startsAt: string; // UTC ISO
  endsAt: string;
  staffProfileId: string;
  staffDisplayName: string;
};

type ServiceRow = {
  id: string;
  duration_minutes: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  price_cents: number;
  deposit_cents: number;
  currency: string;
  name: string;
  studio_id: string;
};

type AddonRow = {
  id: string;
  service_id: string | null;
  duration_minutes: number;
  price_cents: number;
  name: string;
};

function parseTimeOnDate(
  dayLocal: Date,
  time: string,
  timezone: string,
): Date {
  // time is HH:MM or HH:MM:SS
  const [hh, mm] = time.split(":").map(Number);
  const local = new Date(dayLocal);
  local.setHours(hh, mm, 0, 0);
  const localIso = format(local, "yyyy-MM-dd'T'HH:mm:ss");
  return fromZonedTime(localIso, timezone);
}

export function computeServiceTotals(params: {
  services: ServiceRow[];
  addons: AddonRow[];
}) {
  const duration =
    params.services.reduce((sum, s) => sum + s.duration_minutes, 0) +
    params.addons.reduce((sum, a) => sum + a.duration_minutes, 0);
  const bufferBefore = Math.max(
    0,
    ...params.services.map((s) => s.buffer_before_minutes),
  );
  const bufferAfter = Math.max(
    0,
    ...params.services.map((s) => s.buffer_after_minutes),
  );
  const subtotal =
    params.services.reduce((sum, s) => sum + s.price_cents, 0) +
    params.addons.reduce((sum, a) => sum + a.price_cents, 0);
  const deposit = params.services.reduce(
    (sum, s) => sum + (s.deposit_cents || 0),
    0,
  );
  return { duration, bufferBefore, bufferAfter, subtotal, deposit };
}

async function loadBookingCatalog(ctx: AvailabilityContext) {
  const admin = createAdminClient();

  const { data: studio } = await admin
    .from("studios")
    .select("*")
    .eq("id", ctx.studioId)
    .is("deleted_at", null)
    .single();

  if (!studio) throw new Error("Studio not found");

  const { data: settingsRow } = await admin
    .from("studio_settings")
    .select("booking_lead_time_minutes, booking_horizon_days")
    .eq("studio_id", ctx.studioId)
    .maybeSingle();

  const settings = settingsRow;

  const [{ data: services }, { data: addons }, { data: staff }] =
    await Promise.all([
      admin
        .from("services")
        .select("*")
        .eq("studio_id", ctx.studioId)
        .in("id", ctx.serviceIds)
        .eq("is_active", true)
        .is("deleted_at", null),
      ctx.addonIds?.length
        ? admin
            .from("service_addons")
            .select("*")
            .eq("studio_id", ctx.studioId)
            .in("id", ctx.addonIds)
            .eq("is_active", true)
        : Promise.resolve({ data: [] as AddonRow[] }),
      admin
        .from("staff_profiles")
        .select("id, display_name, is_bookable, user_id")
        .eq("studio_id", ctx.studioId)
        .eq("is_bookable", true)
        .is("deleted_at", null),
    ]);

  if (!services?.length || services.length !== ctx.serviceIds.length) {
    throw new Error("One or more services are unavailable");
  }

  const staffIds = (staff ?? []).map((s) => s.id);
  const [{ data: staffServices }, { data: staffLocations }] = await Promise.all([
    staffIds.length
      ? admin
          .from("staff_services")
          .select("staff_profile_id, service_id")
          .in("staff_profile_id", staffIds)
      : Promise.resolve({ data: [] }),
    staffIds.length
      ? admin
          .from("staff_locations")
          .select("staff_profile_id, location_id")
          .in("staff_profile_id", staffIds)
      : Promise.resolve({ data: [] }),
  ]);

  const addonRows = (addons ?? []) as AddonRow[];
  const totals = computeServiceTotals({
    services: services as ServiceRow[],
    addons: addonRows,
  });

  let candidates = (staff ?? []).filter((s) => {
    const assigned =
      staffServices?.filter((a) => a.staff_profile_id === s.id) ?? [];
    const canDoAll = ctx.serviceIds.every((id) =>
      assigned.some((a) => a.service_id === id),
    );
    if (!canDoAll && assigned.length > 0) return false;
    if (ctx.locationId) {
      const locs =
        staffLocations?.filter((l) => l.staff_profile_id === s.id) ?? [];
      if (locs.length > 0 && !locs.some((l) => l.location_id === ctx.locationId)) {
        return false;
      }
    }
    return true;
  });

  if (ctx.staffProfileId) {
    candidates = candidates.filter((s) => s.id === ctx.staffProfileId);
  }

  return {
    studio,
    settings: settings as {
      booking_lead_time_minutes: number;
      booking_horizon_days: number;
    } | null,
    services: services as ServiceRow[],
    addons: addonRows,
    staff: candidates,
    totals,
  };
}

async function loadDayConstraints(params: {
  studioId: string;
  locationId?: string | null;
  staffIds: string[];
  dayStartUtc: Date;
  dayEndUtc: Date;
}) {
  const admin = createAdminClient();
  const staffIds = params.staffIds;

  const [
    { data: studioHours },
    { data: availability },
    { data: breaks },
    { data: blocked },
    { data: appointments },
  ] = await Promise.all([
    admin
      .from("studio_hours")
      .select("*")
      .eq("studio_id", params.studioId)
      .or(
        params.locationId
          ? `location_id.eq.${params.locationId},location_id.is.null`
          : "location_id.is.null",
      ),
    staffIds.length
      ? admin
          .from("staff_availability")
          .select("*")
          .in("staff_profile_id", staffIds)
      : Promise.resolve({ data: [] }),
    staffIds.length
      ? admin
          .from("staff_breaks")
          .select("*")
          .in("staff_profile_id", staffIds)
      : Promise.resolve({ data: [] }),
    admin
      .from("blocked_time")
      .select("*")
      .eq("studio_id", params.studioId)
      .lt("starts_at", params.dayEndUtc.toISOString())
      .gt("ends_at", params.dayStartUtc.toISOString()),
    staffIds.length
      ? admin
          .from("appointments")
          .select(
            "id, staff_profile_id, starts_at, ends_at, buffer_before_minutes, buffer_after_minutes, status, hold_status, hold_expires_at",
          )
          .eq("studio_id", params.studioId)
          .in("staff_profile_id", staffIds)
          .is("deleted_at", null)
          .not(
            "status",
            "in",
            "(cancelled_by_client,cancelled_by_business,no_show,refunded)",
          )
          .lt("starts_at", params.dayEndUtc.toISOString())
          .gt("ends_at", params.dayStartUtc.toISOString())
      : Promise.resolve({ data: [] }),
  ]);

  return {
    studioHours: studioHours ?? [],
    availability: availability ?? [],
    breaks: breaks ?? [],
    blocked: blocked ?? [],
    appointments: appointments ?? [],
  };
}

function rangesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function isSlotFree(params: {
  staffId: string;
  slotStart: Date;
  slotEnd: Date;
  bufferBefore: number;
  bufferAfter: number;
  breaks: {
    staff_profile_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
  }[];
  blocked: {
    staff_profile_id: string | null;
    starts_at: string;
    ends_at: string;
  }[];
  appointments: {
    staff_profile_id: string;
    starts_at: string;
    ends_at: string;
    buffer_before_minutes: number;
    buffer_after_minutes: number;
    hold_status: string | null;
    hold_expires_at: string | null;
  }[];
  timezone: string;
  dayOfWeek: number;
  dayLocal: Date;
}): boolean {
  const occupiedStart = addMinutes(params.slotStart, -params.bufferBefore);
  const occupiedEnd = addMinutes(params.slotEnd, params.bufferAfter);

  for (const br of params.breaks) {
    if (br.staff_profile_id !== params.staffId) continue;
    if (br.day_of_week !== params.dayOfWeek) continue;
    const bStart = parseTimeOnDate(params.dayLocal, br.start_time, params.timezone);
    const bEnd = parseTimeOnDate(params.dayLocal, br.end_time, params.timezone);
    if (rangesOverlap(occupiedStart, occupiedEnd, bStart, bEnd)) return false;
  }

  for (const bl of params.blocked) {
    if (bl.staff_profile_id && bl.staff_profile_id !== params.staffId) continue;
    if (
      rangesOverlap(
        occupiedStart,
        occupiedEnd,
        parseISO(bl.starts_at),
        parseISO(bl.ends_at),
      )
    ) {
      return false;
    }
  }

  for (const appt of params.appointments) {
    if (appt.staff_profile_id !== params.staffId) continue;
    // Ignore expired active holds
    if (
      appt.hold_status === "active" &&
      appt.hold_expires_at &&
      isBefore(parseISO(appt.hold_expires_at), new Date())
    ) {
      continue;
    }
    const aStart = addMinutes(
      parseISO(appt.starts_at),
      -(appt.buffer_before_minutes || 0),
    );
    const aEnd = addMinutes(
      parseISO(appt.ends_at),
      appt.buffer_after_minutes || 0,
    );
    if (rangesOverlap(occupiedStart, occupiedEnd, aStart, aEnd)) return false;
  }

  return true;
}

/**
 * Returns local calendar dates (yyyy-MM-dd in studio TZ) that have at least one open slot.
 */
export async function getAvailableDates(
  ctx: AvailabilityContext,
): Promise<string[]> {
  const catalog = await loadBookingCatalog(ctx);
  if (!catalog.staff.length) return [];

  const timezone = catalog.studio.timezone;
  const lead = catalog.settings?.booking_lead_time_minutes ?? 60;
  const horizon = Math.min(catalog.settings?.booking_horizon_days ?? 60, 45);
  const now = new Date();
  const earliest = addMinutes(now, lead);
  const latest = addDays(now, horizon);

  const startLocal = startOfDay(toZonedTime(earliest, timezone));
  const endLocal = startOfDay(toZonedTime(latest, timezone));
  const days = eachDayOfInterval({ start: startLocal, end: endLocal });

  const dates: string[] = [];
  // Parallelize in chunks to keep latency reasonable
  const chunkSize = 7;
  for (let i = 0; i < days.length; i += chunkSize) {
    const chunk = days.slice(i, i + chunkSize);
    const results = await Promise.all(
      chunk.map(async (day) => {
        const dateKey = format(day, "yyyy-MM-dd");
        const slots = await getAvailableTimeSlots({
          ...ctx,
          date: dateKey,
          _catalog: catalog,
        });
        return slots.length ? dateKey : null;
      }),
    );
    for (const d of results) {
      if (d) dates.push(d);
    }
  }
  return dates;
}

/**
 * Returns available UTC slots for a local studio date.
 */
export async function getAvailableTimeSlots(params: AvailabilityContext & {
  date: string; // yyyy-MM-dd in studio timezone
  _catalog?: Awaited<ReturnType<typeof loadBookingCatalog>>;
}): Promise<TimeSlot[]> {
  const catalog = params._catalog ?? (await loadBookingCatalog(params));
  if (!catalog.staff.length) return [];

  const timezone = catalog.studio.timezone;
  const slotMinutes = params.slotMinutes ?? 15;
  const { duration, bufferBefore, bufferAfter } = catalog.totals;
  const lead = catalog.settings?.booking_lead_time_minutes ?? 60;
  const horizon = catalog.settings?.booking_horizon_days ?? 60;
  const now = new Date();
  const earliest = addMinutes(now, lead);
  const latest = addDays(now, horizon);

  const dayLocal = parseISO(`${params.date}T12:00:00`);
  const dayOfWeek = dayLocal.getDay();

  const dayStartUtc = fromZonedTime(`${params.date}T00:00:00`, timezone);
  const dayEndUtc = fromZonedTime(`${params.date}T23:59:59`, timezone);

  if (dayEndUtc < earliest || dayStartUtc > latest) return [];

  const constraints = await loadDayConstraints({
    studioId: params.studioId,
    locationId: params.locationId,
    staffIds: catalog.staff.map((s) => s.id),
    dayStartUtc,
    dayEndUtc,
  });

  // Studio closed?
  const hoursForDay = constraints.studioHours.filter(
    (h) => h.day_of_week === dayOfWeek,
  );
  if (hoursForDay.length && hoursForDay.every((h) => h.is_closed)) {
    return [];
  }

  const slots: TimeSlot[] = [];
  const seen = new Set<string>();

  for (const member of catalog.staff) {
    const rules = constraints.availability.filter(
      (a) =>
        a.staff_profile_id === member.id &&
        a.day_of_week === dayOfWeek &&
        (!params.locationId ||
          !a.location_id ||
          a.location_id === params.locationId),
    );

    // Intersect with studio hours when present
    const windows: { start: Date; end: Date }[] = [];
    for (const rule of rules) {
      let start = parseTimeOnDate(dayLocal, rule.start_time, timezone);
      let end = parseTimeOnDate(dayLocal, rule.end_time, timezone);

      for (const sh of hoursForDay.filter((h) => !h.is_closed)) {
        const open = parseTimeOnDate(dayLocal, sh.opens_at, timezone);
        const close = parseTimeOnDate(dayLocal, sh.closes_at, timezone);
        const s = start > open ? start : open;
        const e = end < close ? end : close;
        if (s < e) windows.push({ start: s, end: e });
      }
      if (!hoursForDay.length) {
        windows.push({ start, end });
      }
    }

    for (const win of windows) {
      let cursor = win.start;
      while (addMinutes(cursor, duration) <= win.end) {
        const slotEnd = addMinutes(cursor, duration);
        if (cursor < earliest || slotEnd > latest) {
          cursor = addMinutes(cursor, slotMinutes);
          continue;
        }

        const free = isSlotFree({
          staffId: member.id,
          slotStart: cursor,
          slotEnd,
          bufferBefore,
          bufferAfter,
          breaks: constraints.breaks,
          blocked: constraints.blocked,
          appointments: constraints.appointments,
          timezone,
          dayOfWeek,
          dayLocal,
        });

        if (free) {
          const key = `${cursor.toISOString()}|${member.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            slots.push({
              startsAt: cursor.toISOString(),
              endsAt: slotEnd.toISOString(),
              staffProfileId: member.id,
              staffDisplayName: member.display_name,
            });
          }
        }

        cursor = addMinutes(cursor, slotMinutes);
      }
    }
  }

  // For "any available", collapse to earliest unique start times picking first staff
  if (!params.staffProfileId) {
    const byStart = new Map<string, TimeSlot>();
    for (const slot of slots.sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    )) {
      if (!byStart.has(slot.startsAt)) byStart.set(slot.startsAt, slot);
    }
    return [...byStart.values()];
  }

  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export async function previewBookingPricing(ctx: AvailabilityContext) {
  const catalog = await loadBookingCatalog(ctx);
  const currency = catalog.services[0]?.currency ?? "usd";
  const studioDeposit =
    catalog.studio.deposit_required && catalog.totals.deposit === 0
      ? Math.round(
          (catalog.totals.subtotal * (catalog.studio.deposit_bps || 0)) /
            10_000,
        )
      : catalog.totals.deposit;

  return {
    ...catalog.totals,
    deposit: studioDeposit,
    currency,
    timezone: catalog.studio.timezone,
    serviceNames: catalog.services.map((s) => s.name),
    addonNames: catalog.addons.map((a) => a.name),
  };
}
