import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");
  const { id } = await params;
  const supabase = await createClient();
  const { data: client } = await supabase
    .from("client_profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!client) notFound();

  return (
    <>
      <PageHeader title={client.full_name} description={client.email ?? client.phone ?? undefined} />
      <div className="blendr-card space-y-2 p-4 text-sm">
        <p><span className="text-muted-foreground">Email:</span> {client.email ?? "—"}</p>
        <p><span className="text-muted-foreground">Phone:</span> {client.phone ?? "—"}</p>
      </div>
      <div className="mt-6">
        <EmptyState
          title="Appointment history"
          description="Past and upcoming visits for this client will appear here."
        />
      </div>
    </>
  );
}
