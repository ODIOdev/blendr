import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PathPicker } from "@/features/onboarding/path-picker";
import { signOut } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import type { OnboardingPath } from "@/features/onboarding/schemas";
import { dashboardForRole } from "@/lib/auth";
import type { UserRole } from "@/types/domain";

export default async function OnboardingPathPage() {
  const { user } = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile?.onboarding_completed) {
    redirect(dashboardForRole(profile.primary_role as UserRole));
  }

  if (profile?.onboarding_path === "client" && (profile.onboarding_step ?? 1) > 1) {
    redirect("/onboarding/client");
  }
  if (profile?.onboarding_path === "business" && (profile.onboarding_step ?? 1) > 1) {
    redirect("/onboarding/business");
  }
  if (profile?.onboarding_path === "staff" && (profile.onboarding_step ?? 1) >= 1) {
    // Staff may land with token; still allow path page if no invite accepted
    const draft = profile.onboarding_draft as { studio_id?: string } | null;
    if (draft?.studio_id) redirect("/onboarding/staff");
  }

  return (
    <div className="min-h-screen bg-[var(--blendr-light)] px-4 py-10">
      <div className="mx-auto flex max-w-xl items-center justify-between">
        <Link href="/welcome">
          <Image
            src="/brand/blendr-logo.png"
            alt="Blendr"
            width={140}
            height={70}
            className="h-auto w-[120px] object-contain"
            priority
          />
        </Link>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            Sign out
          </Button>
        </form>
      </div>
      <div className="mt-10">
        <PathPicker
          initialPath={(profile?.onboarding_path as OnboardingPath | null) ?? null}
        />
      </div>
    </div>
  );
}
