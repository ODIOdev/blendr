"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  saveBusinessStep,
  startBusinessStripeConnect,
} from "@/features/onboarding/actions";
import {
  BUSINESS_STEPS,
  type BusinessDraft,
} from "@/features/onboarding/schemas";
import {
  DAY_LABELS,
  OnboardingProgress,
  OnboardingShell,
  defaultWeeklyHours,
} from "@/features/onboarding/ui";
import { PROFESSION_LABELS, type ProfessionType } from "@/types/domain";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export function BusinessWizard({ draft }: { draft: BusinessDraft }) {
  const [step, setStep] = useState(Math.max(2, draft.step || 2));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [owner, setOwner] = useState({
    full_name: draft.owner?.full_name ?? "",
    phone: draft.owner?.phone ?? "",
    avatar_url: draft.owner?.avatar_url ?? "",
  });

  const [business, setBusiness] = useState({
    name: draft.business?.name ?? "",
    slug: draft.business?.slug ?? "",
    profession: (draft.business?.profession ?? "barber") as ProfessionType,
    phone: draft.business?.phone ?? "",
    email: draft.business?.email ?? "",
    description: draft.business?.description ?? "",
    website_url: draft.business?.website_url ?? "",
    instagram: draft.business?.instagram ?? "",
    tiktok: draft.business?.tiktok ?? "",
  });

  const [location, setLocation] = useState({
    address_line1: draft.location?.address_line1 ?? "",
    address_line2: draft.location?.address_line2 ?? "",
    city: draft.location?.city ?? "",
    state: draft.location?.state ?? "",
    postal_code: draft.location?.postal_code ?? "",
    timezone: draft.location?.timezone ?? "America/New_York",
    offers_mobile_service: draft.location?.offers_mobile_service ?? false,
  });

  const [service, setService] = useState({
    name: draft.services?.services?.[0]?.name ?? "",
    category: draft.services?.services?.[0]?.category ?? "General",
    description: draft.services?.services?.[0]?.description ?? "",
    duration_minutes: draft.services?.services?.[0]?.duration_minutes ?? 30,
    price_cents: draft.services?.services?.[0]?.price_cents ?? 4500,
    deposit_cents: draft.services?.services?.[0]?.deposit_cents ?? 0,
    deposit_bps: draft.services?.services?.[0]?.deposit_bps ?? 0,
    buffer_before_minutes:
      draft.services?.services?.[0]?.buffer_before_minutes ?? 0,
    buffer_after_minutes:
      draft.services?.services?.[0]?.buffer_after_minutes ?? 0,
    addon_name: draft.services?.services?.[0]?.addons?.[0]?.name ?? "",
    addon_price_cents:
      draft.services?.services?.[0]?.addons?.[0]?.price_cents ?? 0,
  });

  const [availability, setAvailability] = useState({
    weekly_hours: draft.availability?.weekly_hours ?? defaultWeeklyHours(),
    breaks: draft.availability?.breaks ?? [],
    booking_lead_time_minutes:
      draft.availability?.booking_lead_time_minutes ?? 60,
    booking_horizon_days: draft.availability?.booking_horizon_days ?? 60,
  });

  const [staff, setStaff] = useState({
    owner_works_alone: draft.staff?.owner_works_alone ?? true,
    invite_email: draft.staff?.invites?.[0]?.email ?? "",
  });

  const [payments, setPayments] = useState({
    tips_enabled: draft.payments?.tips_enabled ?? true,
    tip_suggestions_cents: draft.payments?.tip_suggestions_cents ?? [
      500, 1000, 1500,
    ],
    deposit_required: draft.payments?.deposit_required ?? false,
    deposit_bps: draft.payments?.deposit_bps ?? 0,
    cancellation_fee_bps: draft.payments?.cancellation_fee_bps ?? 0,
    cancellation_window_hours:
      draft.payments?.cancellation_window_hours ?? 24,
    connect_started: draft.payments?.connect_started ?? false,
  });

  const [subscription, setSubscription] = useState({
    plan_code: draft.subscription?.plan_code ?? "starter",
    start_trial: draft.subscription?.start_trial ?? true,
    billing_method: draft.subscription?.billing_method ?? "skip",
  });

  const [publish, setPublish] = useState(draft.publish?.publish ?? false);

  const professions = useMemo(
    () => Object.entries(PROFESSION_LABELS) as [ProfessionType, string][],
    [],
  );

  function submit(data: unknown) {
    setError(null);
    startTransition(async () => {
      const result = await saveBusinessStep({ step, data });
      if (result && "error" in result && result.error) {
        setError(result.error);
        return;
      }
      if (result && "step" in result && result.step) setStep(result.step);
    });
  }

  return (
    <OnboardingShell
      title="Studio setup"
      description="Build your studio step by step. Progress is saved automatically."
    >
      <OnboardingProgress step={step} total={BUSINESS_STEPS.length} />

      {step === 2 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(owner);
          }}
        >
          <Field label="Full name">
            <Input
              required
              value={owner.full_name}
              onChange={(e) =>
                setOwner((o) => ({ ...o, full_name: e.target.value }))
              }
            />
          </Field>
          <Field label="Phone number">
            <Input
              required
              value={owner.phone}
              onChange={(e) =>
                setOwner((o) => ({ ...o, phone: e.target.value }))
              }
            />
          </Field>
          <Field label="Profile image URL (optional)">
            <Input
              value={owner.avatar_url}
              onChange={(e) =>
                setOwner((o) => ({ ...o, avatar_url: e.target.value }))
              }
            />
          </Field>
          <Nav error={error} pending={pending} />
        </form>
      ) : null}

      {step === 3 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(business);
          }}
        >
          <Field label="Studio name">
            <Input
              required
              value={business.name}
              onChange={(e) => {
                const name = e.target.value;
                setBusiness((b) => ({
                  ...b,
                  name,
                  slug: b.slug || slugify(name),
                }));
              }}
            />
          </Field>
          <Field label="Booking slug">
            <Input
              required
              value={business.slug}
              onChange={(e) =>
                setBusiness((b) => ({ ...b, slug: slugify(e.target.value) }))
              }
            />
          </Field>
          <Field label="Business type">
            <Select
              value={business.profession}
              onValueChange={(v) =>
                setBusiness((b) => ({
                  ...b,
                  profession: v as ProfessionType,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {professions.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Business phone">
            <Input
              required
              value={business.phone}
              onChange={(e) =>
                setBusiness((b) => ({ ...b, phone: e.target.value }))
              }
            />
          </Field>
          <Field label="Business email">
            <Input
              type="email"
              required
              value={business.email}
              onChange={(e) =>
                setBusiness((b) => ({ ...b, email: e.target.value }))
              }
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={business.description}
              onChange={(e) =>
                setBusiness((b) => ({ ...b, description: e.target.value }))
              }
            />
          </Field>
          <Field label="Website">
            <Input
              value={business.website_url}
              placeholder="https://"
              onChange={(e) =>
                setBusiness((b) => ({ ...b, website_url: e.target.value }))
              }
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instagram">
              <Input
                value={business.instagram}
                onChange={(e) =>
                  setBusiness((b) => ({ ...b, instagram: e.target.value }))
                }
              />
            </Field>
            <Field label="TikTok">
              <Input
                value={business.tiktok}
                onChange={(e) =>
                  setBusiness((b) => ({ ...b, tiktok: e.target.value }))
                }
              />
            </Field>
          </div>
          <Nav error={error} pending={pending} back={() => setStep(2)} />
        </form>
      ) : null}

      {step === 4 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(location);
          }}
        >
          <Field label="Address">
            <Input
              required
              value={location.address_line1}
              onChange={(e) =>
                setLocation((l) => ({ ...l, address_line1: e.target.value }))
              }
            />
          </Field>
          <Field label="Address line 2">
            <Input
              value={location.address_line2}
              onChange={(e) =>
                setLocation((l) => ({ ...l, address_line2: e.target.value }))
              }
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City">
              <Input
                required
                value={location.city}
                onChange={(e) =>
                  setLocation((l) => ({ ...l, city: e.target.value }))
                }
              />
            </Field>
            <Field label="State">
              <Input
                required
                value={location.state}
                onChange={(e) =>
                  setLocation((l) => ({ ...l, state: e.target.value }))
                }
              />
            </Field>
            <Field label="ZIP">
              <Input
                required
                value={location.postal_code}
                onChange={(e) =>
                  setLocation((l) => ({ ...l, postal_code: e.target.value }))
                }
              />
            </Field>
          </div>
          <Field label="Timezone">
            <Input
              required
              value={location.timezone}
              onChange={(e) =>
                setLocation((l) => ({ ...l, timezone: e.target.value }))
              }
            />
          </Field>
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <Label>Mobile / house-call service</Label>
            <Switch
              checked={location.offers_mobile_service}
              onCheckedChange={(v) =>
                setLocation((l) => ({ ...l, offers_mobile_service: v }))
              }
            />
          </div>
          <Nav error={error} pending={pending} back={() => setStep(3)} />
        </form>
      ) : null}

      {step === 5 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit({
              services: [
                {
                  name: service.name,
                  category: service.category,
                  description: service.description,
                  duration_minutes: service.duration_minutes,
                  price_cents: service.price_cents,
                  deposit_cents: service.deposit_cents,
                  deposit_bps: service.deposit_bps,
                  buffer_before_minutes: service.buffer_before_minutes,
                  buffer_after_minutes: service.buffer_after_minutes,
                  addons: service.addon_name
                    ? [
                        {
                          name: service.addon_name,
                          price_cents: service.addon_price_cents,
                          duration_minutes: 0,
                        },
                      ]
                    : [],
                },
              ],
            });
          }}
        >
          <Field label="Service name">
            <Input
              required
              value={service.name}
              onChange={(e) =>
                setService((s) => ({ ...s, name: e.target.value }))
              }
            />
          </Field>
          <Field label="Category">
            <Input
              required
              value={service.category}
              onChange={(e) =>
                setService((s) => ({ ...s, category: e.target.value }))
              }
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={service.description}
              onChange={(e) =>
                setService((s) => ({ ...s, description: e.target.value }))
              }
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Duration (minutes)">
              <Input
                type="number"
                required
                value={service.duration_minutes}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    duration_minutes: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Price (cents)">
              <Input
                type="number"
                required
                value={service.price_cents}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    price_cents: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Deposit (cents)">
              <Input
                type="number"
                value={service.deposit_cents}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    deposit_cents: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Deposit % (bps)">
              <Input
                type="number"
                value={service.deposit_bps}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    deposit_bps: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Buffer before (min)">
              <Input
                type="number"
                value={service.buffer_before_minutes}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    buffer_before_minutes: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Buffer after (min)">
              <Input
                type="number"
                value={service.buffer_after_minutes}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    buffer_after_minutes: Number(e.target.value),
                  }))
                }
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Add-on name (optional)">
              <Input
                value={service.addon_name}
                onChange={(e) =>
                  setService((s) => ({ ...s, addon_name: e.target.value }))
                }
              />
            </Field>
            <Field label="Add-on price (cents)">
              <Input
                type="number"
                value={service.addon_price_cents}
                onChange={(e) =>
                  setService((s) => ({
                    ...s,
                    addon_price_cents: Number(e.target.value),
                  }))
                }
              />
            </Field>
          </div>
          <Nav error={error} pending={pending} back={() => setStep(4)} />
        </form>
      ) : null}

      {step === 6 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(availability);
          }}
        >
          <div className="space-y-2">
            {availability.weekly_hours.map((h, idx) => (
              <div
                key={h.day_of_week}
                className="grid grid-cols-[48px_1fr_1fr_auto] items-center gap-2"
              >
                <span className="text-sm font-medium">
                  {DAY_LABELS[h.day_of_week]}
                </span>
                <Input
                  type="time"
                  disabled={h.is_closed}
                  value={h.start_time}
                  onChange={(e) => {
                    const weekly_hours = [...availability.weekly_hours];
                    weekly_hours[idx] = {
                      ...h,
                      start_time: e.target.value,
                    };
                    setAvailability((a) => ({ ...a, weekly_hours }));
                  }}
                />
                <Input
                  type="time"
                  disabled={h.is_closed}
                  value={h.end_time}
                  onChange={(e) => {
                    const weekly_hours = [...availability.weekly_hours];
                    weekly_hours[idx] = { ...h, end_time: e.target.value };
                    setAvailability((a) => ({ ...a, weekly_hours }));
                  }}
                />
                <label className="flex items-center gap-1 text-xs">
                  <input
                    type="checkbox"
                    checked={h.is_closed}
                    onChange={(e) => {
                      const weekly_hours = [...availability.weekly_hours];
                      weekly_hours[idx] = {
                        ...h,
                        is_closed: e.target.checked,
                      };
                      setAvailability((a) => ({ ...a, weekly_hours }));
                    }}
                  />
                  Closed
                </label>
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Booking lead time (min)">
              <Input
                type="number"
                value={availability.booking_lead_time_minutes}
                onChange={(e) =>
                  setAvailability((a) => ({
                    ...a,
                    booking_lead_time_minutes: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Max booking window (days)">
              <Input
                type="number"
                value={availability.booking_horizon_days}
                onChange={(e) =>
                  setAvailability((a) => ({
                    ...a,
                    booking_horizon_days: Number(e.target.value),
                  }))
                }
              />
            </Field>
          </div>
          <Nav error={error} pending={pending} back={() => setStep(5)} />
        </form>
      ) : null}

      {step === 7 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit({
              owner_works_alone: staff.owner_works_alone,
              invites:
                !staff.owner_works_alone && staff.invite_email
                  ? [{ email: staff.invite_email, role: "staff" as const }]
                  : [],
            });
          }}
        >
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <Label>Owner works alone</Label>
            <Switch
              checked={staff.owner_works_alone}
              onCheckedChange={(v) =>
                setStaff((s) => ({ ...s, owner_works_alone: v }))
              }
            />
          </div>
          {!staff.owner_works_alone ? (
            <Field label="Invite staff email">
              <Input
                type="email"
                value={staff.invite_email}
                onChange={(e) =>
                  setStaff((s) => ({ ...s, invite_email: e.target.value }))
                }
              />
            </Field>
          ) : null}
          <p className="text-xs text-[var(--blendr-deep)]/55">
            Services and the primary location are assigned to you automatically.
            Invited staff complete their own onboarding with a secure token.
          </p>
          <Nav error={error} pending={pending} back={() => setStep(6)} />
        </form>
      ) : null}

      {step === 8 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(payments);
          }}
        >
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const result = await startBusinessStripeConnect();
                if (result && "error" in result && result.error) {
                  setError(result.error);
                  return;
                }
                if (result && "url" in result && result.url) {
                  setPayments((p) => ({ ...p, connect_started: true }));
                  window.location.href = result.url;
                }
              });
            }}
          >
            {payments.connect_started
              ? "Continue Stripe Connect"
              : "Create Stripe Connect Express account"}
          </Button>
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <Label>Enable tips</Label>
            <Switch
              checked={payments.tips_enabled}
              onCheckedChange={(v) =>
                setPayments((p) => ({ ...p, tips_enabled: v }))
              }
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <Label>Require deposits</Label>
            <Switch
              checked={payments.deposit_required}
              onCheckedChange={(v) =>
                setPayments((p) => ({ ...p, deposit_required: v }))
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Deposit (bps)">
              <Input
                type="number"
                value={payments.deposit_bps}
                onChange={(e) =>
                  setPayments((p) => ({
                    ...p,
                    deposit_bps: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Cancellation fee (bps)">
              <Input
                type="number"
                value={payments.cancellation_fee_bps}
                onChange={(e) =>
                  setPayments((p) => ({
                    ...p,
                    cancellation_fee_bps: Number(e.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Cancellation window (hours)">
              <Input
                type="number"
                value={payments.cancellation_window_hours}
                onChange={(e) =>
                  setPayments((p) => ({
                    ...p,
                    cancellation_window_hours: Number(e.target.value),
                  }))
                }
              />
            </Field>
          </div>
          <Nav error={error} pending={pending} back={() => setStep(7)} />
        </form>
      ) : null}

      {step === 9 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(subscription);
          }}
        >
          <Field label="Plan">
            <Select
              value={subscription.plan_code}
              onValueChange={(v) =>
                setSubscription((s) => ({
                  ...s,
                  plan_code: v as "starter" | "growth" | "scale",
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="starter">Starter (trial)</SelectItem>
                <SelectItem value="growth">Growth</SelectItem>
                <SelectItem value="scale">Scale</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <Label>Start free trial</Label>
            <Switch
              checked={subscription.start_trial}
              onCheckedChange={(v) =>
                setSubscription((s) => ({ ...s, start_trial: v }))
              }
            />
          </div>
          <p className="text-sm text-[var(--blendr-deep)]/60">
            Billing method can be added after onboarding. Trial starts now.
          </p>
          <Nav error={error} pending={pending} back={() => setStep(8)} />
        </form>
      ) : null}

      {step === 10 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit({ publish });
          }}
        >
          <div className="rounded-xl border border-black/10 bg-white p-4 text-sm">
            <p className="font-medium text-[var(--blendr-deep)]">
              Preview {business.name || "your studio"}
            </p>
            <p className="mt-1 text-[var(--blendr-deep)]/60">
              Public page: /book/{business.slug || "your-slug"}
            </p>
            <p className="mt-2 text-[var(--blendr-deep)]/60">
              {business.description || "No description yet."}
            </p>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <Label>Publish studio now</Label>
            <Switch checked={publish} onCheckedChange={setPublish} />
          </div>
          <Nav
            error={error}
            pending={pending}
            back={() => setStep(9)}
            label="Finish setup"
          />
        </form>
      ) : null}
    </OnboardingShell>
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

function Nav({
  error,
  pending,
  back,
  label = "Continue",
}: {
  error: string | null;
  pending: boolean;
  back?: () => void;
  label?: string;
}) {
  return (
    <div className="space-y-3 pt-2">
      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        {back ? (
          <Button type="button" variant="outline" onClick={back} disabled={pending}>
            Back
          </Button>
        ) : null}
        <Button
          type="submit"
          disabled={pending}
          className="flex-1 bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
        >
          {pending ? "Saving…" : label}
        </Button>
      </div>
    </div>
  );
}
