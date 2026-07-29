import { notFound } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageHeader } from "@/components/shared/page-header";
import { ServiceCard } from "@/components/shared/service-card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { rel } from "@/lib/supabase/rel";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: service } = await supabase
    .from("services")
    .select("*, studios(name, slug)")
    .eq("id", id)
    .maybeSingle();
  if (!service) notFound();
  const studio = rel<{ name: string; slug: string } | null>(service.studios);

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-lg items-center px-4">
          <Logo variant="icon" href="/explore" className="h-8 w-8" />
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-8">
        <PageHeader title="Service" description={studio?.name} />
        <ServiceCard
          name={service.name}
          description={service.description}
          durationMinutes={service.duration_minutes}
          priceCents={service.price_cents}
          currency={service.currency}
        />
        {studio ? (
          <Button asChild className="mt-6 min-h-11 w-full bg-blue-600">
            <Link href={`/book/${studio.slug}`}>Book this service</Link>
          </Button>
        ) : null}
      </main>
    </div>
  );
}
