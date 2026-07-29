"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createBookingHold,
  getAvailableDates,
  getAvailableTimeSlots,
  getBookingPricing,
} from "@/features/bookings/actions";
import { formatMoney } from "@/lib/money";
import type { Tables } from "@/types/database";
import type { TimeSlot } from "@/features/bookings/availability";

type StaffOption = Pick<
  Tables<"staff_profiles">,
  "id" | "display_name" | "is_bookable"
>;
type LocationOption = Pick<
  Tables<"studio_locations">,
  "id" | "name" | "city" | "is_primary"
>;
type AddonOption = Pick<
  Tables<"service_addons">,
  "id" | "name" | "price_cents" | "duration_minutes" | "service_id"
>;

const STEPS = [
  "Location",
  "Service",
  "Add-ons",
  "Staff",
  "Date",
  "Time",
  "Notes",
  "Review",
  "Pay",
] as const;

function newIdempotencyKey() {
  return `book_${crypto.randomUUID()}`;
}

export function BookingWizard({
  studioId,
  studioSlug,
  studioName,
  timezone,
  locations,
  services,
  addons,
  staff,
}: {
  studioId: string;
  studioSlug: string;
  studioName: string;
  timezone: string;
  locations: LocationOption[];
  services: Tables<"services">[];
  addons: AddonOption[];
  staff: StaffOption[];
}) {
  const [step, setStep] = useState(locations.length > 1 ? 0 : 1);
  const [locationId, setLocationId] = useState<string | null>(
    locations.find((l) => l.is_primary)?.id ?? locations[0]?.id ?? null,
  );
  const [serviceIds, setServiceIds] = useState<string[]>(
    services[0] ? [services[0].id] : [],
  );
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState<string | null>(null); // null = any
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [notes, setNotes] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [dates, setDates] = useState<string[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [pricing, setPricing] = useState<{
    subtotal: number;
    deposit: number;
    duration: number;
    currency: string;
  } | null>(null);
  const [loadingDates, setLoadingDates] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [idempotencyKey] = useState(newIdempotencyKey);

  const selectedServices = useMemo(
    () => services.filter((s) => serviceIds.includes(s.id)),
    [services, serviceIds],
  );

  const relevantAddons = useMemo(
    () =>
      addons.filter(
        (a) => !a.service_id || serviceIds.includes(a.service_id),
      ),
    [addons, serviceIds],
  );

  const selection = useMemo(
    () => ({
      studio_id: studioId,
      location_id: locationId,
      service_ids: serviceIds,
      addon_ids: addonIds,
      staff_profile_id: staffId,
      slot_minutes: 15,
    }),
    [studioId, locationId, serviceIds, addonIds, staffId],
  );

  useEffect(() => {
    if (step < 4 || !serviceIds.length) return;
    let cancelled = false;
    setLoadingDates(true);
    getAvailableDates(selection).then((result) => {
      if (cancelled) return;
      setLoadingDates(false);
      if (result.error) {
        setError(result.error);
        setDates([]);
        return;
      }
      setDates(result.data ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [step, selection, serviceIds.length]);

  useEffect(() => {
    if (!date || !serviceIds.length) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSlot(null);
    getAvailableTimeSlots({ ...selection, date }).then((result) => {
      if (cancelled) return;
      setLoadingSlots(false);
      if (result.error) {
        setError(result.error);
        setSlots([]);
        return;
      }
      setSlots(result.data ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [date, selection, serviceIds.length]);

  useEffect(() => {
    if (!serviceIds.length) return;
    getBookingPricing(selection).then((result) => {
      if (result.data) {
        setPricing({
          subtotal: result.data.subtotal,
          deposit: result.data.deposit,
          duration: result.data.duration,
          currency: result.data.currency,
        });
      }
    });
  }, [selection, serviceIds.length]);

  if (!services.length || !staff.length) {
    return (
      <div className="blendr-card p-8 text-center">
        <p className="font-medium text-[var(--blendr-deep)]">Not bookable yet</p>
        <p className="mt-2 text-sm text-[var(--blendr-deep)]/60">
          This studio has not published services or staff availability.
        </p>
      </div>
    );
  }

  function next() {
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(s - 1, locations.length > 1 ? 0 : 1));
  }

  function submitHold() {
    if (!slot) {
      setError("Select a time slot");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await createBookingHold({
        ...selection,
        starts_at: slot.startsAt,
        staff_profile_id: slot.staffProfileId,
        client_name: clientName,
        client_email: clientEmail,
        client_phone: clientPhone || undefined,
        notes: notes || undefined,
        idempotency_key: idempotencyKey,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      const data = result.data as {
        checkoutUrl?: string | null;
        appointmentId?: string;
      };
      if (data?.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      window.location.href = `/book/${studioSlug}/success`;
    });
  }

  return (
    <div className="blendr-card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <span
            key={label}
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
              i === step
                ? "bg-[var(--blendr-royal)] text-white"
                : i < step
                  ? "bg-[var(--blendr-royal)]/10 text-[var(--blendr-royal)]"
                  : "bg-black/5 text-[var(--blendr-deep)]/40"
            }`}
          >
            {label}
          </span>
        ))}
      </div>

      {step === 0 ? (
        <Step
          title="Select location"
          onBack={undefined}
          onNext={() => locationId && next()}
          nextDisabled={!locationId}
        >
          <OptionList
            options={locations.map((l) => ({
              id: l.id,
              title: l.name,
              subtitle: l.city ?? undefined,
              selected: locationId === l.id,
            }))}
            onSelect={setLocationId}
          />
        </Step>
      ) : null}

      {step === 1 ? (
        <Step title="Select service" onBack={locations.length > 1 ? back : undefined} onNext={() => serviceIds.length && next()} nextDisabled={!serviceIds.length}>
          <div className="space-y-2">
            {services.map((s) => {
              const selected = serviceIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setServiceIds((prev) =>
                      selected
                        ? prev.filter((id) => id !== s.id)
                        : [...prev, s.id],
                    )
                  }
                  className={`w-full rounded-xl border px-4 py-3 text-left ${
                    selected
                      ? "border-[var(--blendr-royal)] bg-[var(--blendr-royal)]/5"
                      : "border-black/10"
                  }`}
                >
                  <p className="font-medium">{s.name}</p>
                  <p className="text-sm text-[var(--blendr-deep)]/60">
                    {s.duration_minutes} min ·{" "}
                    {formatMoney(s.price_cents, s.currency)}
                  </p>
                </button>
              );
            })}
          </div>
        </Step>
      ) : null}

      {step === 2 ? (
        <Step
          title="Optional add-ons"
          onBack={back}
          onNext={next}
          nextLabel={relevantAddons.length ? "Continue" : "Skip"}
        >
          {!relevantAddons.length ? (
            <Empty text="No add-ons for these services." />
          ) : (
            <div className="space-y-2">
              {relevantAddons.map((a) => {
                const checked = addonIds.includes(a.id);
                return (
                  <label
                    key={a.id}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-black/10 p-3"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) =>
                        setAddonIds((prev) =>
                          v ? [...prev, a.id] : prev.filter((id) => id !== a.id),
                        )
                      }
                    />
                    <span className="flex-1 text-sm">
                      {a.name}
                      <span className="block text-[var(--blendr-deep)]/55">
                        +{a.duration_minutes}m ·{" "}
                        {formatMoney(a.price_cents, "usd")}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </Step>
      ) : null}

      {step === 3 ? (
        <Step title="Select staff" onBack={back} onNext={next}>
          <OptionList
            options={[
              {
                id: "any",
                title: "Any available",
                subtitle: "We’ll assign the first open provider",
                selected: staffId === null,
              },
              ...staff.map((s) => ({
                id: s.id,
                title: s.display_name,
                selected: staffId === s.id,
              })),
            ]}
            onSelect={(id) => setStaffId(id === "any" ? null : id)}
          />
        </Step>
      ) : null}

      {step === 4 ? (
        <Step
          title="Select date"
          onBack={back}
          onNext={() => date && next()}
          nextDisabled={!date}
        >
          {loadingDates ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : !dates.length ? (
            <Empty text="No available dates in the booking window." />
          ) : (
            <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
              {dates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDate(d)}
                  className={`rounded-xl border px-2 py-3 text-center text-sm ${
                    date === d
                      ? "border-[var(--blendr-royal)] bg-[var(--blendr-royal)]/5"
                      : "border-black/10"
                  }`}
                >
                  <span className="block text-xs text-[var(--blendr-deep)]/50">
                    {format(parseISO(`${d}T12:00:00`), "EEE")}
                  </span>
                  {format(parseISO(`${d}T12:00:00`), "MMM d")}
                </button>
              ))}
            </div>
          )}
        </Step>
      ) : null}

      {step === 5 ? (
        <Step
          title="Select time"
          onBack={back}
          onNext={() => slot && next()}
          nextDisabled={!slot}
        >
          <p className="mb-3 text-xs text-[var(--blendr-deep)]/50">
            Times shown in {timezone}
          </p>
          {loadingSlots ? (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 9 }).map((_, i) => (
                <Skeleton key={i} className="h-11 rounded-xl" />
              ))}
            </div>
          ) : !slots.length ? (
            <Empty text="No open times for this date." />
          ) : (
            <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">
              {slots.map((s) => (
                <button
                  key={`${s.startsAt}-${s.staffProfileId}`}
                  type="button"
                  onClick={() => setSlot(s)}
                  className={`rounded-xl border px-2 py-2.5 text-sm ${
                    slot?.startsAt === s.startsAt
                      ? "border-[var(--blendr-royal)] bg-[var(--blendr-royal)]/5"
                      : "border-black/10"
                  }`}
                >
                  {format(parseISO(s.startsAt), "h:mm a")}
                </button>
              ))}
            </div>
          )}
        </Step>
      ) : null}

      {step === 6 ? (
        <Step title="Your details" onBack={back} onNext={() => clientName && clientEmail && next()} nextDisabled={!clientName || !clientEmail}>
          <div className="space-y-3">
            <Field label="Full name">
              <Input value={clientName} onChange={(e) => setClientName(e.target.value)} required />
            </Field>
            <Field label="Email">
              <Input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} required />
            </Field>
            <Field label="Phone">
              <Input value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
            </Field>
            <Field label="Booking notes">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, preferences…" />
            </Field>
          </div>
        </Step>
      ) : null}

      {step === 7 || step === 8 ? (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--blendr-deep)]">
            {step === 7 ? "Review pricing" : "Confirm & pay"}
          </h2>
          <div className="rounded-xl border border-black/10 bg-white p-4 text-sm">
            <p className="font-medium">{studioName}</p>
            <p className="mt-2 text-[var(--blendr-deep)]/65">
              {selectedServices.map((s) => s.name).join(" + ")}
              {slot
                ? ` · ${format(parseISO(slot.startsAt), "EEE, MMM d · h:mm a")}`
                : null}
            </p>
            {slot ? (
              <p className="text-[var(--blendr-deep)]/55">
                with {slot.staffDisplayName}
              </p>
            ) : null}
            <div className="mt-4 space-y-1 border-t border-black/5 pt-3">
              <Row
                label="Subtotal"
                value={formatMoney(
                  pricing?.subtotal ?? 0,
                  pricing?.currency ?? "usd",
                )}
              />
              <Row label="Duration" value={`${pricing?.duration ?? 0} min`} />
              {(pricing?.deposit ?? 0) > 0 ? (
                <Row
                  label="Deposit due now"
                  value={formatMoney(pricing!.deposit, pricing!.currency)}
                />
              ) : (
                <Row
                  label="Due now"
                  value={formatMoney(
                    pricing?.subtotal ?? 0,
                    pricing?.currency ?? "usd",
                  )}
                />
              )}
            </div>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={back} disabled={pending}>
              Back
            </Button>
            {step === 7 ? (
              <Button
                className="flex-1 bg-[var(--blendr-royal)]"
                onClick={next}
              >
                Continue to payment
              </Button>
            ) : (
              <Button
                className="flex-1 bg-[var(--blendr-royal)]"
                disabled={pending}
                onClick={submitHold}
              >
                {pending
                  ? "Reserving…"
                  : (pricing?.deposit ?? 0) > 0
                    ? "Pay deposit"
                    : "Confirm booking"}
              </Button>
            )}
          </div>
          <p className="text-xs text-[var(--blendr-deep)]/45">
            We’ll hold your slot for 10 minutes. Confirmation only happens after
            trusted payment verification — not from this browser alone.
          </p>
        </div>
      ) : null}

      {error && step < 7 ? (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Step({
  title,
  children,
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "Continue",
}: {
  title: string;
  children: React.ReactNode;
  onBack?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[var(--blendr-deep)]">{title}</h2>
      {children}
      <div className="flex gap-2 pt-2">
        {onBack ? (
          <Button type="button" variant="outline" onClick={onBack}>
            Back
          </Button>
        ) : null}
        {onNext ? (
          <Button
            type="button"
            className="flex-1 bg-[var(--blendr-royal)]"
            disabled={nextDisabled}
            onClick={onNext}
          >
            {nextLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function OptionList({
  options,
  onSelect,
}: {
  options: {
    id: string;
    title: string;
    subtitle?: string;
    selected: boolean;
  }[];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onSelect(opt.id)}
          className={`w-full rounded-xl border px-4 py-3 text-left ${
            opt.selected
              ? "border-[var(--blendr-royal)] bg-[var(--blendr-royal)]/5"
              : "border-black/10"
          }`}
        >
          <p className="font-medium">{opt.title}</p>
          {opt.subtitle ? (
            <p className="text-sm text-[var(--blendr-deep)]/60">{opt.subtitle}</p>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-[var(--blendr-deep)]/60">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-black/10 px-4 py-8 text-center text-sm text-[var(--blendr-deep)]/55">
      {text}
    </p>
  );
}
