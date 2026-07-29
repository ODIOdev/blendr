import { notFound } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageHeader } from "@/components/shared/page-header";
import { ServiceCard } from "@/components/shared/service-card";
import { ProviderCard } from "@/components/shared/provider-card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function StudioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: studio } = await supabase
    .from("studios")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!studio) notFound();

  const [{ data: services }, { data: staff }] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, description, duration_minutes, price_cents, currency")
      .eq("studio_id", studio.id)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("sort_order")
      .limit(24),
    supabase
      .from("staff_profiles")
      .select("id, display_name, title, avatar_url")
      .eq("studio_id", studio.id)
      .eq("is_bookable", true)
      .is("deleted_at", null)
      .order("sort_order")
      .limit(12),
  ]);

  return (
    <div className="min-h-dvh bg-background">
      <div className="bg-navy-900 px-4 pb-10 pt-6 text-white">
        <div className="mx-auto max-w-6xl">
          <Logo variant="icon" href="/explore" className="mb-6 h-8 w-8 brightness-0 invert" />
          <p className="text-xs font-medium uppercase tracking-wide text-white/60">
            {studio.profession?.replaceAll('_', ' ') ?? "Studio"}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{studio.name}</h1>
          {studio.country ? (
            <p className="mt-2 text-sm text-white/70">{studio.country}</p>
          ) : null}
          <Button asChild className="mt-6 min-h-11 bg-blue-500 hover:bg-blue-600">
            <Link href={`/book/${studio.slug}`}>Book now</Link>
          </Button>
        </div>
      </div>
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        {studio.description ? (
          <section>
            <PageHeader title="About" />
            <p className="text-sm leading-relaxed text-muted-foreground">{studio.description}</p>
          </section>
        ) : null}
        <section>
          <PageHeader title="Services" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(services ?? []).map((s) => (
              <ServiceCard
                key={s.id}
                href={`/services/${s.id}`}
                name={s.name}
                description={s.description}
                durationMinutes={s.duration_minutes}
                priceCents={s.price_cents}
                currency={s.currency}
              />
            ))}
          </div>
        </section>
        <section>
          <PageHeader title="Providers" />
          <div className="grid gap-3 sm:grid-cols-2">
            {(staff ?? []).map((p) => (
              <ProviderCard
                key={p.id}
                href={`/providers/${p.id}`}
                name={p.display_name}
                title={p.title}
                studioName={studio.name}
                imageUrl={p.avatar_url}
              />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
