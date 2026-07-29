import { redirect } from "next/navigation";
import { requireUser, dashboardForRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/domain";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function OnboardingCompletePage() {
  const { user } = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed, primary_role, full_name")
    .eq("id", user.id)
    .single();

  if (!profile?.onboarding_completed) {
    redirect("/onboarding");
  }

  const role = profile.primary_role as UserRole;
  const dest = dashboardForRole(role);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--blendr-deep)] px-4 py-12 text-white">
      <div className="w-full max-w-md text-center">
        <Image
          src="/brand/blendr-logo.png"
          alt="Blendr"
          width={200}
          height={100}
          className="mx-auto h-auto w-[180px] object-contain brightness-0 invert"
          priority
        />
        <h1
          className="mt-8 text-3xl font-semibold"
          style={{ fontFamily: "var(--font-display)" }}
        >
          You’re all set
        </h1>
        <p className="mt-3 text-white/65">
          {profile.full_name
            ? `Welcome, ${profile.full_name}. `
            : ""}
          Your {role.replaceAll("_", " ")} workspace is ready.
        </p>
        <Button
          asChild
          className="mt-8 h-12 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
        >
          <Link href={dest}>Go to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
