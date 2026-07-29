import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser, dashboardForRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BusinessWizard } from "@/features/onboarding/business-wizard";
import type { BusinessDraft } from "@/features/onboarding/schemas";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import type { UserRole } from "@/types/domain";

export default async function BusinessOnboardingPage() {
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

  if (profile?.onboarding_path && profile.onboarding_path !== "business") {
    redirect(`/onboarding/${profile.onboarding_path}`);
  }

  if (!profile?.onboarding_path) {
    redirect("/onboarding");
  }

  const draft = (profile.onboarding_draft ?? {
    path: "business",
    step: profile.onboarding_step ?? 2,
  }) as BusinessDraft;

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
        <BusinessWizard
          draft={{ ...draft, path: "business", step: draft.step || 2 }}
        />
      </div>
    </div>
  );
}
