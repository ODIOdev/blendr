import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageHeader } from "@/components/shared/page-header";
import { StudioCard } from "@/components/shared/studio-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function StudiosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();
  let query = supabase
    .from("studios")
    .select("id, name, slug, country, profession")
    .eq("is_published", true)
    .is("deleted_at", null)
    .order("name")
    .limit(48);
  if (q?.trim()) query = query.ilike("name", `%${q.trim()}%`);
  const { data: studios } = await query;

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Logo variant="icon" href="/explore" className="h-8 w-8" />
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/explore">Explore</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <PageHeader title="Studios" description={q ? `Results for “${q}”` : "Browse published studios."} />
        {studios?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {studios.map((s) => (
              <StudioCard key={s.id} href={`/studios/${s.slug}`} name={s.name} city={s.country} category={s.profession?.replaceAll('_', ' ')} />
            ))}
          </div>
        ) : (
          <EmptyState title="No studios found" description="Try another search or browse categories." />
        )}
      </main>
    </div>
  );
}
