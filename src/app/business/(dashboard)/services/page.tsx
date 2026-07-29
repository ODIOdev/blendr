import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { ServiceForm } from "@/features/services/service-form";

export default async function ServicesPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const supabase = await createClient();
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .eq("studio_id", studio.id)
    .order("sort_order", { ascending: true });

  return (
    <>
      <PageHeader
        title="Services"
        description="Manage what clients can book."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {!services?.length ? (
            <EmptyState
              title="No services yet"
              description="Add your first service so clients can book."
            />
          ) : (
            services.map((service) => (
              <article key={service.id} className="blendr-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[var(--blendr-deep)]">
                      {service.name}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
                      {service.duration_minutes} min ·{" "}
                      {formatMoney(service.price_cents, service.currency)}
                    </p>
                    {service.description ? (
                      <p className="mt-2 text-sm text-[var(--blendr-deep)]/70">
                        {service.description}
                      </p>
                    ) : null}
                  </div>
                  <span className="text-xs font-medium uppercase tracking-wide text-[var(--blendr-navy)]/50">
                    {service.is_active ? "Active" : "Hidden"}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
        <ServiceForm studioId={studio.id} />
      </div>
    </>
  );
}
