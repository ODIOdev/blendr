"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  signInWithOAuth,
  signInWithPassword,
  signUpWithPassword,
} from "@/features/auth/actions";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "login"
          ? await signInWithPassword(formData)
          : await signUpWithPassword(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--blendr-light)] px-4 py-10">
      <div className="blendr-card w-full max-w-md p-6 sm:p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo variant="full" priority className="w-[200px]" />
          <p className="mt-3 text-sm text-[var(--blendr-deep)]/60">
            All In One Unisex OS
          </p>
        </div>

        <h1 className="text-xl font-semibold text-[var(--blendr-deep)]">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
          {mode === "login"
            ? "Sign in to manage bookings and your studio."
            : "Start booking clients or open a studio."}
        </p>

        <div className="mt-6 grid gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await signInWithOAuth("google");
                if (result?.error) setError(result.error);
              })
            }
          >
            Continue with Google
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await signInWithOAuth("apple");
                if (result?.error) setError(result.error);
              })
            }
          >
            Continue with Apple
          </Button>
        </div>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-[var(--blendr-deep)]/40">
          <div className="h-px flex-1 bg-black/10" />
          or
          <div className="h-px flex-1 bg-black/10" />
        </div>

        <form action={onSubmit} className="space-y-4">
          {mode === "signup" ? (
            <div className="space-y-2">
              <Label htmlFor="full_name">Full name</Label>
              <Input
                id="full_name"
                name="full_name"
                required
                autoComplete="name"
              />
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="w-full bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
            disabled={pending}
          >
            {pending
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--blendr-deep)]/60">
          {mode === "login" ? (
            <>
              New to Blendr?{" "}
              <Link href="/signup" className="font-medium text-[var(--blendr-royal)]">
                Sign up
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-[var(--blendr-royal)]">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
