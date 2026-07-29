import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { ClientForm } from "@/features/clients/client-form";
import { rel } from "@/lib/supabase/rel";

export default async function ClientsPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("studio_clients")
    .select(
      "id, studio_id, client_profiles(full_name, email, phone, notes_private)",
    )
    .eq("studio_id", studio.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const clients =
    rows?.map((row) => {
      const profile = rel<{
        full_name: string;
        email: string | null;
        phone: string | null;
        notes_private: string | null;
      } | null>(row.client_profiles);
      return {
        id: row.id,
        full_name: profile?.full_name ?? "Client",
        email: profile?.email,
        phone: profile?.phone,
        notes: profile?.notes_private,
      };
    }) ?? [];

  return (
    <>
      <PageHeader title="Clients" description="Your CRM and visit notes." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {!clients.length ? (
            <EmptyState
              title="No clients yet"
              description="Clients appear when they book, or add them manually."
            />
          ) : (
            clients.map((client) => (
              <article key={client.id} className="blendr-card p-4">
                <h3 className="font-semibold text-[var(--blendr-deep)]">
                  {client.full_name}
                </h3>
                <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
                  {[client.email, client.phone].filter(Boolean).join(" · ") ||
                    "No contact info"}
                </p>
                {client.notes ? (
                  <p className="mt-2 text-sm text-[var(--blendr-deep)]/70">
                    {client.notes}
                  </p>
                ) : null}
              </article>
            ))
          )}
        </div>
        <ClientForm studioId={studio.id} />
      </div>
    </>
  );
}
