"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser, dashboardForRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import type { UserRole } from "@/types/domain";

const emailPasswordSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  full_name: z.string().min(1).max(120).optional(),
});

function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

function missingSupabaseError() {
  return {
    error:
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the dev server.",
  };
}

async function redirectAfterAuth(userId: string) {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed, primary_role, onboarding_path")
    .eq("id", userId)
    .maybeSingle();

  if (!profile?.onboarding_completed) {
    if (profile?.onboarding_path === "client") redirect("/onboarding/client");
    if (profile?.onboarding_path === "business") redirect("/onboarding/business");
    if (profile?.onboarding_path === "staff") redirect("/onboarding/staff");
    redirect("/onboarding");
  }

  redirect(dashboardForRole((profile.primary_role as UserRole) ?? "client"));
}

export async function signInWithPassword(formData: FormData) {
  if (!isSupabaseConfigured()) return missingSupabaseError();

  const parsed = emailPasswordSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.message };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unable to load session" };

  await redirectAfterAuth(user.id);
}

export async function signUpWithPassword(formData: FormData) {
  if (!isSupabaseConfigured()) return missingSupabaseError();

  const parsed = emailPasswordSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    full_name: String(formData.get("full_name") ?? "") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid signup" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: `${appUrl()}/auth/callback`,
    },
  });

  if (error) return { error: error.message };

  // If email confirmation is disabled, session exists — continue into app
  if (data.session?.user) {
    await redirectAfterAuth(data.session.user.id);
  }

  redirect("/auth/sign-in?message=check_email");
}

export async function signInWithMagicLink(formData: FormData) {
  if (!isSupabaseConfigured()) return missingSupabaseError();

  const email = String(formData.get("email") ?? "");
  const parsed = z.string().email().safeParse(email);
  if (!parsed.success) return { error: "Enter a valid email" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: `${appUrl()}/auth/callback`,
      shouldCreateUser: true,
    },
  });

  if (error) return { error: error.message };
  return { success: true, message: "Check your email for a magic link." };
}

export async function signInWithOAuth(provider: "google" | "apple") {
  if (!isSupabaseConfigured()) return missingSupabaseError();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${appUrl()}/auth/callback`,
    },
  });

  if (error) return { error: error.message };
  if (data.url) redirect(data.url);
  return { error: "OAuth URL missing" };
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const parsed = z.string().email().safeParse(email);
  if (!parsed.success) return { error: "Enter a valid email" };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${appUrl()}/auth/reset-password`,
  });

  if (error) return { error: error.message };
  return {
    success: true,
    message: "If an account exists, a reset link is on the way.",
  };
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/sign-in?message=password_updated");
  }

  await redirectAfterAuth(user.id);
}

export async function resendVerificationEmail() {
  const session = await requireUser();
  const email = session.user.email;
  if (!email) return { error: "No email on account" };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${appUrl()}/auth/callback` },
  });

  if (error) return { error: error.message };
  return { success: true, message: "Verification email sent." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/welcome");
}

export async function updateProfileAction(input: unknown) {
  const parsed = z
    .object({
      full_name: z.string().min(1).max(120),
      phone: z.string().max(40).optional(),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile" };
  }

  const { user } = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
    })
    .eq("id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}
