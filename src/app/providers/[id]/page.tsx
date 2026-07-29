import { notFound } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageHeader } from "@/components/shared/page-header";
import { ProviderCard } from "@/components/shared/provider-card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { rel } from "@/lib/supabase/rel";

export default async function ProviderProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: provider } = await supabase
    .from("staff_profiles")
    .select("*, studios(name, slug)")
    .eq("id", id)
    .maybeSingle();
  if (!provider) notFound();
  const studio = rel<{ name: string; slug: string } | null>(provider.studios);

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-lg items-center px-4">
          <Logo variant="icon" href="/explore" className="h-8 w-8" />
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-8">
        <PageHeader title="Provider" />
        <ProviderCard
          name={provider.display_name}
          title={provider.title}
          studioName={studio?.name}
          imageUrl={provider.avatar_url}
        />
        {provider.bio ? (
          <p className="mt-4 text-sm text-muted-foreground">{provider.bio}</p>
        ) : null}
        {studio ? (
          <Button asChild className="mt-6 min-h-11 w-full bg-blue-600">
            <Link href={`/book/${studio.slug}`}>Book with {provider.display_name}</Link>
          </Button>
        ) : null}
      </main>
    </div>
  );
}
