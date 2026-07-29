"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { saveClientStep } from "@/features/onboarding/actions";
import {
  CLIENT_STEPS,
  SERVICE_INTEREST_LABELS,
  type ClientDraft,
  type serviceInterestSchema,
} from "@/features/onboarding/schemas";
import { OnboardingProgress, OnboardingShell } from "@/features/onboarding/ui";
import type { z } from "zod";

type Interest = z.infer<typeof serviceInterestSchema>;

export function ClientWizard({ draft }: { draft: ClientDraft }) {
  const [step, setStep] = useState(Math.max(2, draft.step || 2));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [profile, setProfile] = useState({
    full_name: draft.profile?.full_name ?? "",
    phone: draft.profile?.phone ?? "",
    avatar_url: draft.profile?.avatar_url ?? "",
    preferred_language: draft.profile?.preferred_language ?? "en",
  });
  const [location, setLocation] = useState({
    location_permission: draft.location?.location_permission ?? "skipped",
    city: draft.location?.city ?? "",
    state: draft.location?.state ?? "",
    search_radius_miles: draft.location?.search_radius_miles ?? 25,
  });
  const [interests, setInterests] = useState<Interest[]>(
    draft.interests?.service_interests ?? [],
  );
  const [notifications, setNotifications] = useState({
    notify_email: draft.notifications?.notify_email ?? true,
    notify_sms: draft.notifications?.notify_sms ?? true,
    notify_push: draft.notifications?.notify_push ?? true,
    notify_promotional: draft.notifications?.notify_promotional ?? false,
  });

  const interestEntries = useMemo(
    () => Object.entries(SERVICE_INTEREST_LABELS) as [Interest, string][],
    [],
  );

  function submit(data: unknown) {
    setError(null);
    startTransition(async () => {
      const result = await saveClientStep({ step, data });
      if (result && "error" in result && result.error) {
        setError(result.error);
        return;
      }
      if (result && "step" in result && result.step) setStep(result.step);
    });
  }

  return (
    <OnboardingShell
      title="Client setup"
      description="Tell us how you want to book. Progress is saved after every step."
    >
      <OnboardingProgress step={step} total={CLIENT_STEPS.length} />

      {step === 2 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(profile);
          }}
        >
          <Field label="Full name">
            <Input
              required
              value={profile.full_name}
              onChange={(e) =>
                setProfile((p) => ({ ...p, full_name: e.target.value }))
              }
            />
          </Field>
          <Field label="Phone number">
            <Input
              required
              value={profile.phone}
              onChange={(e) =>
                setProfile((p) => ({ ...p, phone: e.target.value }))
              }
            />
          </Field>
          <Field label="Profile image URL (optional)">
            <Input
              value={profile.avatar_url}
              placeholder="https://"
              onChange={(e) =>
                setProfile((p) => ({ ...p, avatar_url: e.target.value }))
              }
            />
          </Field>
          <Field label="Preferred language">
            <Input
              value={profile.preferred_language}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  preferred_language: e.target.value,
                }))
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
            submit(location);
          }}
        >
          <div className="flex items-center justify-between rounded-xl border border-black/10 p-3">
            <div>
              <p className="text-sm font-medium">Location permission</p>
              <p className="text-xs text-[var(--blendr-deep)]/55">
                Optional — helps nearby discovery.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!navigator.geolocation) {
                  setLocation((l) => ({ ...l, location_permission: "denied" }));
                  return;
                }
                navigator.geolocation.getCurrentPosition(
                  () =>
                    setLocation((l) => ({
                      ...l,
                      location_permission: "granted",
                    })),
                  () =>
                    setLocation((l) => ({
                      ...l,
                      location_permission: "denied",
                    })),
                );
              }}
            >
              {location.location_permission === "granted"
                ? "Granted"
                : "Allow"}
            </Button>
          </div>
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
          <Field label="Search radius (miles)">
            <Input
              type="number"
              min={1}
              max={250}
              value={location.search_radius_miles}
              onChange={(e) =>
                setLocation((l) => ({
                  ...l,
                  search_radius_miles: Number(e.target.value),
                }))
              }
            />
          </Field>
          <Nav error={error} pending={pending} back={() => setStep(2)} />
        </form>
      ) : null}

      {step === 4 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit({ service_interests: interests });
          }}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {interestEntries.map(([key, label]) => {
              const checked = interests.includes(key);
              return (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-black/10 p-3 text-sm"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => {
                      setInterests((prev) =>
                        v
                          ? [...prev, key]
                          : prev.filter((i) => i !== key),
                      );
                    }}
                  />
                  {label}
                </label>
              );
            })}
          </div>
          <Nav error={error} pending={pending} back={() => setStep(3)} />
        </form>
      ) : null}

      {step === 5 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(notifications);
          }}
        >
          {(
            [
              ["notify_email", "Email"],
              ["notify_sms", "SMS"],
              ["notify_push", "Push notifications"],
              ["notify_promotional", "Promotional notifications"],
            ] as const
          ).map(([key, label]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-xl border border-black/10 p-3"
            >
              <Label htmlFor={key}>{label}</Label>
              <Switch
                id={key}
                checked={notifications[key]}
                onCheckedChange={(v) =>
                  setNotifications((n) => ({ ...n, [key]: v }))
                }
              />
            </div>
          ))}
          <Nav error={error} pending={pending} back={() => setStep(4)} />
        </form>
      ) : null}

      {step === 6 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit({ skip_payment: true });
          }}
        >
          <p className="rounded-xl border border-black/10 bg-white p-4 text-sm text-[var(--blendr-deep)]/70">
            Add a payment method later when you book. You can skip this step.
          </p>
          <Nav
            error={error}
            pending={pending}
            back={() => setStep(5)}
            label="Skip & finish"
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
