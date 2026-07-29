import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { StudioCard } from "@/components/shared/studio-card";
import { GoogleMapsCard } from "@/components/shared/google-maps-card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const CATEGORIES = [
  { slug: "hair", label: "Hair" },
  { slug: "nails", label: "Nails" },
  { slug: "skin", label: "Skin" },
  { slug: "barber", label: "Barber" },
  { slug: "wellness", label: "Wellness" },
  { slug: "makeup", label: "Makeup" },
];

export default async function ExplorePage() {
  const configured = isSupabaseConfigured();
  const studios = configured
    ? (
        await (await createClient())
          .from("studios")
          .select("id, name, slug, country, profession")
          .eq("is_published", true)
          .is("deleted_at", null)
          .order("name")
          .limit(12)
      ).data
    : [];

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Logo variant="icon" className="h-8 w-8" />
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/auth/sign-in">Sign in</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        {!configured ? (
          <div className="mb-6 rounded-xl border border-warning/30 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code>, then restart{" "}
            <code className="font-mono">npm run dev</code>.
          </div>
        ) : null}
        <PageHeader
          title="Explore"
          description="Find beauty and wellness studios near you."
        />
        <form action="/studios" className="mb-8">
          <SearchInput placeholder="Search studios or services" />
        </form>
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Categories
          </h2>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={`/categories/${c.slug}`}
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:border-blue-500 hover:bg-blue-100/40"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Studios</h2>
            <Link href="/studios" className="text-sm font-medium text-blue-600">
              View all
            </Link>
          </div>
          {studios?.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {studios.map((s) => (
                <StudioCard
                  key={s.id}
                  href={`/studios/${s.slug}`}
                  name={s.name}
                  city={s.country}
                  category={s.profession?.replaceAll("_", " ")}
                />
              ))}
            </div>
          ) : (
            <GoogleMapsCard
              query="barber hair salon nail spa near me"
              title="Find studios on the map"
              description={
                configured
                  ? "No published studios in your feed yet — browse nearby on Google Maps."
                  : "Connect Supabase to list Blendr studios, or explore nearby on the map."
              }
              height={360}
            />
          )}
        </section>
      </main>
    </div>
  );
}
