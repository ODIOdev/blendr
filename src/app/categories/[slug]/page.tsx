import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageHeader } from "@/components/shared/page-header";
import { StudioCard } from "@/components/shared/studio-card";
import { EmptyState } from "@/components/shared/empty-state";
import { createClient } from "@/lib/supabase/server";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const label = slug.replaceAll("-", " ");
  const supabase = await createClient();
  const { data: studios } = await supabase
    .from("studios")
    .select("id, name, slug, country, profession")
    .eq("is_published", true)
    .ilike("profession", `%${label}%`)
    .is("deleted_at", null)
    .limit(24);

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4">
          <Logo variant="icon" href="/explore" className="h-8 w-8" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <PageHeader title={label} description="Studios in this category." />
        {studios?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {studios.map((s) => (
              <StudioCard key={s.id} href={`/studios/${s.slug}`} name={s.name} city={s.country} category={s.profession?.replaceAll('_', ' ')} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No studios in this category"
            description="Try another category from Explore."
            action={
              <Link href="/explore" className="text-sm font-medium text-blue-600">
                Back to explore
              </Link>
            }
          />
        )}
      </main>
    </div>
  );
}
