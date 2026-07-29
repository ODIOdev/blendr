import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ProviderCard } from "@/components/shared/provider-card";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");
  const { id } = await params;
  const supabase = await createClient();
  const { data: staff } = await supabase
    .from("staff_profiles")
    .select("*")
    .eq("id", id)
    .eq("studio_id", studio.id)
    .maybeSingle();
  if (!staff) notFound();

  return (
    <>
      <PageHeader title={staff.display_name} description={staff.title ?? "Team member"} />
      <ProviderCard
        name={staff.display_name}
        title={staff.title}
        studioName={studio.name}
        imageUrl={staff.avatar_url}
      />
      {staff.bio ? (
        <p className="mt-4 text-sm text-muted-foreground">{staff.bio}</p>
      ) : null}
    </>
  );
}
