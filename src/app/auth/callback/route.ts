import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DASHBOARD_HOME, type UserRole } from "@/types/domain";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed, primary_role, onboarding_path")
          .eq("id", user.id)
          .maybeSingle();

        if (!profile?.onboarding_completed) {
          const path =
            profile?.onboarding_path === "client"
              ? "/onboarding/client"
              : profile?.onboarding_path === "business"
                ? "/onboarding/business"
                : profile?.onboarding_path === "staff"
                  ? "/onboarding/staff"
                  : "/onboarding";
          return NextResponse.redirect(`${origin}${path}`);
        }

        const role = (profile.primary_role as UserRole) ?? "client";
        const dest = next && next.startsWith("/") ? next : DASHBOARD_HOME[role];
        return NextResponse.redirect(`${origin}${dest}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/auth/sign-in?error=auth`);
}
