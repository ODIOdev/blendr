"use client";

import { useEffect, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  acceptStaffInvite,
  saveStaffStep,
} from "@/features/onboarding/actions";
import { STAFF_STEPS, type StaffDraft } from "@/features/onboarding/schemas";
import {
  DAY_LABELS,
  OnboardingProgress,
  OnboardingShell,
  defaultWeeklyHours,
} from "@/features/onboarding/ui";

type StudioService = { id: string; name: string; duration_minutes: number };

export function StaffWizard({
  draft,
  services,
}: {
  draft: StaffDraft;
  services: StudioService[];
}) {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") ?? "";

  const [step, setStep] = useState(Math.max(1, draft.step || 1));
  const [token, setToken] = useState(draft.invite_token ?? tokenFromUrl);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [studioName, setStudioName] = useState(draft.studio_name ?? "");

  const [profile, setProfile] = useState({
    display_name: draft.profile?.display_name ?? "",
    title: draft.profile?.title ?? "",
    phone: draft.profile?.phone ?? "",
    bio: draft.profile?.bio ?? "",
    avatar_url: draft.profile?.avatar_url ?? "",
  });
  const [serviceIds, setServiceIds] = useState<string[]>(
    draft.services?.service_ids ?? [],
  );
  const [hours, setHours] = useState(
    draft.hours?.weekly_hours ?? defaultWeeklyHours(),
  );

  useEffect(() => {
    if (tokenFromUrl && !draft.invite_token && step === 1) {
      setToken(tokenFromUrl);
    }
  }, [tokenFromUrl, draft.invite_token, step]);

  return (
    <OnboardingShell
      title="Join your studio"
      description={
        studioName
          ? `Setting up your profile for ${studioName}.`
          : "Open your invitation to continue."
      }
    >
      <OnboardingProgress step={step} total={STAFF_STEPS.length} />

      {step === 1 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const result = await acceptStaffInvite({ token });
              if (result && "error" in result && result.error) {
                setError(result.error);
                return;
              }
              if (result && "studioName" in result && result.studioName) {
                setStudioName(result.studioName);
              }
              if (result && "step" in result && result.step) setStep(result.step);
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="token">Invitation token</Label>
            <Input
              id="token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste invitation token"
            />
          </div>
          <p className="text-xs text-[var(--blendr-deep)]/55">
            You must sign in with the invited email. Roles come from the
            invitation — not from the browser.
          </p>
          <Nav error={error} pending={pending} label="Accept invitation" />
        </form>
      ) : null}

      {step === 2 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const result = await saveStaffStep({ step: 2, data: profile });
              if (result && "error" in result && result.error) setError(result.error);
              else if (result && "step" in result && result.step) setStep(result.step);
            });
          }}
        >
          <Field label="Display name">
            <Input
              required
              value={profile.display_name}
              onChange={(e) =>
                setProfile((p) => ({ ...p, display_name: e.target.value }))
              }
            />
          </Field>
          <Field label="Title">
            <Input
              value={profile.title}
              onChange={(e) =>
                setProfile((p) => ({ ...p, title: e.target.value }))
              }
            />
          </Field>
          <Field label="Phone">
            <Input
              value={profile.phone}
              onChange={(e) =>
                setProfile((p) => ({ ...p, phone: e.target.value }))
              }
            />
          </Field>
          <Field label="Bio">
            <Input
              value={profile.bio}
              onChange={(e) =>
                setProfile((p) => ({ ...p, bio: e.target.value }))
              }
            />
          </Field>
          <Field label="Avatar URL">
            <Input
              value={profile.avatar_url}
              onChange={(e) =>
                setProfile((p) => ({ ...p, avatar_url: e.target.value }))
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
            setError(null);
            startTransition(async () => {
              const result = await saveStaffStep({
                step: 3,
                data: { service_ids: serviceIds },
              });
              if (result && "error" in result && result.error) setError(result.error);
              else if (result && "step" in result && result.step) setStep(result.step);
            });
          }}
        >
          {!services.length ? (
            <p className="text-sm text-[var(--blendr-deep)]/60">
              This studio has no services yet. Ask the owner to add services,
              then resume.
            </p>
          ) : (
            <div className="grid gap-2">
              {services.map((svc) => {
                const checked = serviceIds.includes(svc.id);
                return (
                  <label
                    key={svc.id}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-black/10 p-3 text-sm"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => {
                        setServiceIds((prev) =>
                          v
                            ? [...prev, svc.id]
                            : prev.filter((id) => id !== svc.id),
                        );
                      }}
                    />
                    <span>
                      {svc.name}{" "}
                      <span className="text-[var(--blendr-deep)]/45">
                        · {svc.duration_minutes}m
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <Nav error={error} pending={pending} back={() => setStep(2)} />
        </form>
      ) : null}

      {step === 4 ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const result = await saveStaffStep({
                step: 4,
                data: { weekly_hours: hours },
              });
              if (result && "error" in result && result.error) setError(result.error);
            });
          }}
        >
          <div className="space-y-2">
            {hours.map((h, idx) => (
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
                    const next = [...hours];
                    next[idx] = { ...h, start_time: e.target.value };
                    setHours(next);
                  }}
                />
                <Input
                  type="time"
                  disabled={h.is_closed}
                  value={h.end_time}
                  onChange={(e) => {
                    const next = [...hours];
                    next[idx] = { ...h, end_time: e.target.value };
                    setHours(next);
                  }}
                />
                <label className="flex items-center gap-1 text-xs">
                  <input
                    type="checkbox"
                    checked={h.is_closed}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...h, is_closed: e.target.checked };
                      setHours(next);
                    }}
                  />
                  Closed
                </label>
              </div>
            ))}
          </div>
          <Nav
            error={error}
            pending={pending}
            back={() => setStep(3)}
            label="Complete"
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
