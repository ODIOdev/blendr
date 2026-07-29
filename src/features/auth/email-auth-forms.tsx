"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AuthBrandHeader,
  AuthLegalFooter,
  AuthShell,
} from "@/features/auth/auth-shell";
import {
  requestPasswordReset,
  signInWithMagicLink,
  signInWithOAuth,
  signInWithPassword,
  signUpWithPassword,
  updatePassword,
} from "@/features/auth/actions";

type AuthActionResult =
  | { error: string }
  | { success: boolean; message: string }
  | undefined;

function actionError(result: AuthActionResult) {
  return result && "error" in result ? result.error : null;
}

function actionMessage(result: AuthActionResult) {
  return result && "message" in result ? result.message : null;
}

function ErrorBanner({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p
      className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200"
      role="alert"
    >
      {error}
    </p>
  );
}

function SuccessBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-emerald-500/15 px-3 py-2 text-sm text-emerald-200">
      {message}
    </p>
  );
}

const fieldClass =
  "border-white/20 bg-white/5 text-white placeholder:text-white/35 focus-visible:ring-white/40";
const labelClass = "text-white/80";

export function SignInForm({ message }: { message?: string | null }) {
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    message === "check_email"
      ? "Check your email to verify your account, then sign in."
      : message === "password_updated"
        ? "Password updated. Sign in with your new password."
        : null,
  );
  const [showMagic, setShowMagic] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <AuthShell>
      <AuthBrandHeader title="Sign in" subtitle="Continue to your Blendr workspace." />

      <div className="mb-4 grid gap-2">
        <Button
          type="button"
          disabled={pending}
          className="h-11 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
          onClick={() =>
            startTransition(async () => {
              const result = await signInWithOAuth("google");
              const err = actionError(result);
              if (err) setError(err);
            })
          }
        >
          Continue with Google
        </Button>
        <Button
          type="button"
          disabled={pending}
          className="h-11 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
          onClick={() =>
            startTransition(async () => {
              const result = await signInWithOAuth("apple");
              const err = actionError(result);
              if (err) setError(err);
            })
          }
        >
          Continue with Apple
        </Button>
      </div>

      <div className="my-4 flex items-center gap-3 text-xs uppercase tracking-wide text-white/35">
        <div className="h-px flex-1 bg-white/15" />
        or email
        <div className="h-px flex-1 bg-white/15" />
      </div>

      {showMagic ? (
        <form
          className="space-y-4"
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const result = await signInWithMagicLink(fd);
              const err = actionError(result);
              if (err) setError(err);
              else {
                const msg = actionMessage(result);
                if (msg) setInfo(msg);
              }
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="magic_email" className={labelClass}>
              Email
            </Label>
            <Input
              id="magic_email"
              name="email"
              type="email"
              required
              className={fieldClass}
              autoComplete="email"
            />
          </div>
          <ErrorBanner error={error} />
          <SuccessBanner message={info} />
          <Button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-xl bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
          >
            {pending ? "Sending…" : "Send magic link"}
          </Button>
          <button
            type="button"
            className="w-full text-sm text-white/55 underline-offset-2 hover:underline"
            onClick={() => setShowMagic(false)}
          >
            Use password instead
          </button>
        </form>
      ) : (
        <form
          className="space-y-4"
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const result = await signInWithPassword(fd);
              const err = actionError(result);
              if (err) setError(err);
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="email" className={labelClass}>
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              className={fieldClass}
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className={labelClass}>
                Password
              </Label>
              <Link
                href="/auth/forgot-password"
                className="text-xs text-white/55 underline-offset-2 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              className={fieldClass}
              autoComplete="current-password"
            />
          </div>
          <ErrorBanner error={error} />
          <SuccessBanner message={info} />
          <Button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-xl bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
          >
            {pending ? "Signing in…" : "Sign in"}
          </Button>
          <button
            type="button"
            className="w-full text-sm text-white/55 underline-offset-2 hover:underline"
            onClick={() => setShowMagic(true)}
          >
            Use magic link instead
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-white/55">
        New to Blendr?{" "}
        <Link href="/auth/sign-up" className="font-medium text-white underline-offset-2 hover:underline">
          Sign up
        </Link>
      </p>
      <AuthLegalFooter />
    </AuthShell>
  );
}

export function SignUpForm({
  supabaseConfigured = true,
}: {
  supabaseConfigured?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <AuthShell>
      <AuthBrandHeader
        title="Create your account"
        subtitle="Bookings, clients, and payments in one place."
      />

      {!supabaseConfigured ? (
        <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-3 text-sm text-amber-100">
          <p className="font-medium">Auth backend required</p>
          <p className="mt-1 text-amber-100/80">
            Create a free project at{" "}
            <a
              href="https://supabase.com/dashboard"
              className="underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
            >
              supabase.com
            </a>
            , copy Project URL + anon key into{" "}
            <code className="rounded bg-black/30 px-1">.env.local</code>, apply
            migrations, then restart the server.
          </p>
        </div>
      ) : null}

      <div className="mb-4 grid gap-2">
        <Button
          type="button"
          disabled={pending || !supabaseConfigured}
          className="h-11 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
          onClick={() =>
            startTransition(async () => {
              const result = await signInWithOAuth("google");
              const err = actionError(result);
              if (err) setError(err);
            })
          }
        >
          Continue with Google
        </Button>
        <Button
          type="button"
          disabled={pending || !supabaseConfigured}
          className="h-11 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
          onClick={() =>
            startTransition(async () => {
              const result = await signInWithOAuth("apple");
              const err = actionError(result);
              if (err) setError(err);
            })
          }
        >
          Continue with Apple
        </Button>
      </div>

      <form
        className="space-y-4"
        action={(fd) => {
          setError(null);
          startTransition(async () => {
            const result = await signUpWithPassword(fd);
            const err = actionError(result);
            if (err) setError(err);
          });
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="full_name" className={labelClass}>
            Full name
          </Label>
          <Input
            id="full_name"
            name="full_name"
            required
            className={fieldClass}
            autoComplete="name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email" className={labelClass}>
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            className={fieldClass}
            autoComplete="email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password" className={labelClass}>
            Password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            className={fieldClass}
            autoComplete="new-password"
          />
        </div>
        <ErrorBanner error={error} />
        <Button
          type="submit"
          disabled={pending || !supabaseConfigured}
          className="h-11 w-full rounded-xl bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
        >
          {pending ? "Creating…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-white/55">
        Already have an account?{" "}
        <Link href="/auth/sign-in" className="font-medium text-white underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
      <AuthLegalFooter />
    </AuthShell>
  );
}

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <AuthShell>
      <AuthBrandHeader
        title="Reset password"
        subtitle="We’ll email you a secure reset link."
      />
      <form
        className="space-y-4"
        action={(fd) => {
          setError(null);
          startTransition(async () => {
            const result = await requestPasswordReset(fd);
            const err = actionError(result);
            if (err) setError(err);
            else {
              const msg = actionMessage(result);
              if (msg) setInfo(msg);
            }
          });
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="email" className={labelClass}>
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            className={fieldClass}
            autoComplete="email"
          />
        </div>
        <ErrorBanner error={error} />
        <SuccessBanner message={info} />
        <Button
          type="submit"
          disabled={pending}
          className="h-11 w-full rounded-xl bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
        >
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-white/55">
        <Link href="/auth/sign-in" className="underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ResetPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <AuthShell>
      <AuthBrandHeader
        title="Choose a new password"
        subtitle="Enter a new password for your Blendr account."
      />
      <form
        className="space-y-4"
        action={(fd) => {
          setError(null);
          startTransition(async () => {
            const result = await updatePassword(fd);
            const err = actionError(result);
            if (err) setError(err);
          });
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="password" className={labelClass}>
            New password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            className={fieldClass}
            autoComplete="new-password"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm_password" className={labelClass}>
            Confirm password
          </Label>
          <Input
            id="confirm_password"
            name="confirm_password"
            type="password"
            required
            minLength={8}
            className={fieldClass}
            autoComplete="new-password"
          />
        </div>
        <ErrorBanner error={error} />
        <Button
          type="submit"
          disabled={pending}
          className="h-11 w-full rounded-xl bg-[var(--blendr-royal)] hover:bg-[var(--blendr-electric)]"
        >
          {pending ? "Saving…" : "Update password"}
        </Button>
      </form>
    </AuthShell>
  );
}
