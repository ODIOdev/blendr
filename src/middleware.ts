import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import type { UserRole } from "@/types/domain";
import { DASHBOARD_HOME } from "@/types/domain";

const PROTECTED_PREFIXES = [
  "/client",
  "/business",
  "/staff",
  "/admin",
  "/onboarding",
];

const AUTH_PAGES = [
  "/auth",
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/forgot-password",
  "/login",
  "/signup",
  "/welcome",
];

function roleAllowed(pathname: string, role: UserRole | null): boolean {
  if (!role) return false;
  if (pathname.startsWith("/admin")) return role === "platform_admin";
  if (pathname.startsWith("/business")) {
    return (
      role === "business_owner" ||
      role === "studio_admin" ||
      role === "platform_admin"
    );
  }
  if (pathname.startsWith("/staff")) {
    return (
      role === "staff" ||
      role === "business_owner" ||
      role === "studio_admin" ||
      role === "platform_admin"
    );
  }
  if (pathname.startsWith("/client")) return true;
  return true;
}

function onboardingResumePath(path: string | null | undefined): string {
  if (path === "client") return "/onboarding/client";
  if (path === "business") return "/onboarding/business";
  if (path === "staff") return "/onboarding/staff";
  return "/onboarding";
}

export async function middleware(request: NextRequest) {
  // Session refresh on every matched request
  const { supabaseResponse, user, supabase } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthPage = AUTH_PAGES.some(
    (p) => pathname === p || (p !== "/auth" && pathname.startsWith(p)),
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/sign-in";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Reset password requires an authenticated recovery session
  if (pathname.startsWith("/auth/reset-password") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/forgot-password";
    return NextResponse.redirect(url);
  }

  if (user && supabase && (isAuthPage || pathname === "/")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("primary_role, onboarding_completed, onboarding_path")
      .eq("id", user.id)
      .maybeSingle();

    // Allow landing on marketing home while signed in
    if (pathname === "/") {
      return supabaseResponse;
    }

    const url = request.nextUrl.clone();
    if (!profile?.onboarding_completed) {
      url.pathname = onboardingResumePath(profile?.onboarding_path);
      return NextResponse.redirect(url);
    }

    url.pathname =
      DASHBOARD_HOME[(profile.primary_role as UserRole) ?? "client"];
    return NextResponse.redirect(url);
  }

  if (user && supabase && isProtected) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("primary_role, onboarding_completed, onboarding_path")
      .eq("id", user.id)
      .maybeSingle();

    const onOnboarding = pathname.startsWith("/onboarding");

    if (profile && !profile.onboarding_completed && !onOnboarding) {
      const url = request.nextUrl.clone();
      url.pathname = onboardingResumePath(profile.onboarding_path);
      return NextResponse.redirect(url);
    }

    if (profile?.onboarding_completed && onOnboarding && pathname !== "/onboarding/complete") {
      const url = request.nextUrl.clone();
      url.pathname = DASHBOARD_HOME[profile.primary_role as UserRole];
      return NextResponse.redirect(url);
    }

    if (
      profile?.onboarding_completed &&
      !onOnboarding &&
      !roleAllowed(pathname, profile.primary_role as UserRole)
    ) {
      const url = request.nextUrl.clone();
      url.pathname = DASHBOARD_HOME[profile.primary_role as UserRole];
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|icons/|manifest.webmanifest|api/webhooks/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
