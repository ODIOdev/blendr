"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { selectOnboardingPath } from "@/features/onboarding/actions";
import { OnboardingShell } from "@/features/onboarding/ui";
import type { OnboardingPath } from "@/features/onboarding/schemas";

const options: {
  path: OnboardingPath;
  title: string;
  description: string;
}[] = [
  {
    path: "client",
    title: "I’m a Client",
    description: "Find studios and book appointments.",
  },
  {
    path: "business",
    title: "I’m a Business Owner",
    description: "Run bookings, clients, and payments.",
  },
  {
    path: "staff",
    title: "I’m Joining a Studio",
    description: "Accept an invitation and set up your chair.",
  },
];

export function PathPicker({
  initialPath,
}: {
  initialPath?: OnboardingPath | null;
}) {
  const [path, setPath] = useState<OnboardingPath | null>(initialPath ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <OnboardingShell
      title="How will you use Blendr?"
      description="Choose your account path. You can exit anytime and resume later."
    >
      <div className="grid gap-3">
        {options.map((opt) => (
          <button
            key={opt.path}
            type="button"
            onClick={() => setPath(opt.path)}
            className={`rounded-2xl border p-4 text-left transition ${
              path === opt.path
                ? "border-[var(--blendr-royal)] bg-[var(--blendr-royal)]/5"
                : "border-black/10 bg-white hover:border-black/20"
            }`}
          >
            <p className="font-semibold text-[var(--blendr-deep)]">{opt.title}</p>
            <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
              {opt.description}
            </p>
          </button>
        ))}
      </div>

      {error ? (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <Button
        className="mt-6 h-11 w-full bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
        disabled={!path || pending}
        onClick={() => {
          if (!path) return;
          setError(null);
          startTransition(async () => {
            const result = await selectOnboardingPath(path);
            if (result && "error" in result && result.error) setError(result.error);
          });
        }}
      >
        {pending ? "Saving…" : "Continue"}
      </Button>
    </OnboardingShell>
  );
}
