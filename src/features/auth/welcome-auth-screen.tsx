"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  AuthBrandHeader,
  AuthLegalFooter,
  AuthShell,
} from "@/features/auth/auth-shell";
import { signInWithOAuth } from "@/features/auth/actions";

export function WelcomeAuthScreen() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function oauth(provider: "google" | "apple") {
    setError(null);
    startTransition(async () => {
      const result = await signInWithOAuth(provider);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <AuthShell>
      <AuthBrandHeader />

      <div className="space-y-3">
        <Button
          type="button"
          disabled={pending}
          onClick={() => oauth("google")}
          className="h-12 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
        >
          Continue with Google
        </Button>
        <Button
          type="button"
          disabled={pending}
          onClick={() => oauth("apple")}
          className="h-12 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
        >
          Continue with Apple
        </Button>
        <Button
          asChild
          variant="outline"
          disabled={pending}
          className="h-12 w-full rounded-xl border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
        >
          <Link href="/auth/sign-in">Continue with Email</Link>
        </Button>
      </div>

      {error ? (
        <p
          className="mt-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <p className="mt-6 text-center text-sm text-white/55">
        New here?{" "}
        <Link href="/auth/sign-up" className="font-medium text-white underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>

      <AuthLegalFooter />
    </AuthShell>
  );
}
