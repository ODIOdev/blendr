import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser, dashboardForRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { StaffWizard } from "@/features/onboarding/staff-wizard";
import type { StaffDraft } from "@/features/onboarding/schemas";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import type { UserRole } from "@/types/domain";

export default async function StaffOnboardingPage() {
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

  if (profile?.onboarding_path && profile.onboarding_path !== "staff") {
    redirect(`/onboarding/${profile.onboarding_path}`);
  }

  const draft = (profile?.onboarding_draft ?? {
    path: "staff",
    step: 1,
  }) as StaffDraft;

  let services: { id: string; name: string; duration_minutes: number }[] = [];
  if (draft.studio_id) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("services")
      .select("id, name, duration_minutes")
      .eq("studio_id", draft.studio_id)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true });
    services = data ?? [];
  }

  return (
    <div className="min-h-screen bg-[var(--blendr-light)] px-4 py-10">
      <div className="mx-auto flex max-w-xl items-center justify-between">
        <Link href="/onboarding">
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
        <Suspense fallback={<p className="text-sm text-[var(--blendr-deep)]/55">Loading…</p>}>
          <StaffWizard
            draft={{ ...draft, path: "staff", step: draft.step || 1 }}
            services={services}
          />
        </Suspense>
      </div>
    </div>
  );
}
