import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { AppointmentCard } from "@/components/shared/appointment-card";
import { ProviderCard } from "@/components/shared/provider-card";
import { StudioCard } from "@/components/shared/studio-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatSlot } from "@/lib/dates";
import { rel } from "@/lib/supabase/rel";

const CATEGORIES = [
  { slug: "hair", label: "Hair" },
  { slug: "nails", label: "Nails" },
  { slug: "skin", label: "Skin" },
  { slug: "barber", label: "Barber" },
  { slug: "spa", label: "Spa" },
  { slug: "makeup", label: "Makeup" },
];

export default async function ClientHomePage() {
  const { user, profile } = await requireUser();
  const supabase = await createClient();
  const firstName =
    profile.full_name?.split(" ")[0] ??
    user.email?.split("@")[0] ??
    "there";

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const { data: clientProfile } = await supabase
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  const nowIso = new Date().toISOString();

  const [{ data: upcoming }, { data: past }, { data: studios }, { data: staff }] =
    await Promise.all([
      clientProfile
        ? supabase
            .from("appointments")
            .select(
              "*, appointment_services(service_name), studios(name, slug)",
            )
            .eq("client_profile_id", clientProfile.id)
            .gte("starts_at", nowIso)
            .is("deleted_at", null)
            .order("starts_at", { ascending: true })
            .limit(1)
        : Promise.resolve({ data: [] }),
      clientProfile
        ? supabase
            .from("appointments")
            .select(
              "*, appointment_services(service_name), studios(name, slug, profession)",
            )
            .eq("client_profile_id", clientProfile.id)
            .lt("starts_at", nowIso)
            .is("deleted_at", null)
            .order("starts_at", { ascending: false })
            .limit(4)
        : Promise.resolve({ data: [] }),
      supabase
        .from("studios")
        .select("id, name, slug, country, profession")
        .eq("is_published", true)
        .is("deleted_at", null)
        .order("name")
        .limit(6),
      supabase
        .from("staff_profiles")
        .select("id, display_name, title, avatar_url, studios(name, slug)")
        .eq("is_bookable", true)
        .is("deleted_at", null)
        .order("sort_order")
        .limit(6),
    ]);

  const next = upcoming?.[0];
  const nextLines = next
    ? rel<{ service_name: string }[] | null>(next.appointment_services)
    : null;
  const nextStudio = next
    ? rel<{ name: string; slug: string } | null>(next.studios)
    : null;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted-foreground">
          {format(new Date(), "EEEE, MMM d")}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {greeting}, {firstName}
        </h1>
      </div>

      <Link href="/client/search" className="block">
        <SearchInput placeholder="Search studios, services, providers" />
      </Link>

      <section>
        <PageHeader
          title="Upcoming"
          className="mb-3"
          actions={
            <Button asChild variant="ghost" size="sm" className="min-h-11">
              <Link href="/client/appointments">See all</Link>
            </Button>
          }
        />
        {next ? (
          <AppointmentCard
            href={`/client/appointments/${next.id}`}
            title={nextLines?.[0]?.service_name ?? "Appointment"}
            subtitle={nextStudio?.name}
            startsAtLabel={formatSlot(new Date(next.starts_at))}
            status={next.status}
            amountCents={next.total_cents}
            currency={next.currency}
          />
        ) : (
          <EmptyState
            title="No upcoming appointments"
            description="Explore studios and book your next visit."
            action={
              <Button asChild className="min-h-11 bg-blue-600">
                <Link href="/client/explore">Explore</Link>
              </Button>
            }
          />
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Categories
        </h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/categories/${c.slug}`}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:border-blue-500 hover:bg-blue-100/40"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <PageHeader
          title="Recommended nearby"
          className="mb-3"
          actions={
            <Button asChild variant="ghost" size="sm" className="min-h-11">
              <Link href="/client/explore">Explore</Link>
            </Button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {(staff ?? []).slice(0, 4).map((p) => {
            const studio = rel<{ name: string; slug: string } | null>(
              p.studios,
            );
            return (
              <ProviderCard
                key={p.id}
                href={`/providers/${p.id}`}
                name={p.display_name}
                title={p.title}
                studioName={studio?.name}
                imageUrl={p.avatar_url}
              />
            );
          })}
        </div>
        {!staff?.length ? (
          <EmptyState
            title="No providers yet"
            description="Published bookable providers will appear here."
          />
        ) : null}
      </section>

      <section>
        <PageHeader
          title="Favorite studios"
          className="mb-3"
          actions={
            <Button asChild variant="ghost" size="sm" className="min-h-11">
              <Link href="/client/favorites">View all</Link>
            </Button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(studios ?? []).slice(0, 3).map((s) => (
            <StudioCard
              key={s.id}
              href={`/studios/${s.slug}`}
              name={s.name}
              city={s.country}
              category={s.profession?.replaceAll("_", " ")}
            />
          ))}
        </div>
      </section>

      <section>
        <PageHeader title="Rebook" className="mb-3" />
        {past?.length ? (
          <div className="space-y-3">
            {past.slice(0, 2).map((appt) => {
              const lines = rel<{ service_name: string }[] | null>(
                appt.appointment_services,
              );
              const studio = rel<
                | { name: string; slug: string; profession: string }
                | null
              >(appt.studios);
              return (
                <div
                  key={appt.id}
                  className="blendr-card flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="font-medium">
                      {lines?.[0]?.service_name ?? "Service"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {studio?.name}
                    </p>
                  </div>
                  {studio ? (
                    <Button asChild size="sm" className="min-h-11 bg-blue-600">
                      <Link href={`/book/${studio.slug}`}>Book again</Link>
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Nothing to rebook"
            description="Completed visits will show here for one-tap rebooking."
          />
        )}
      </section>

      <section>
        <PageHeader title="Recent activity" className="mb-3" />
        {past?.length ? (
          <ul className="space-y-2">
            {past.map((appt) => {
              const lines = rel<{ service_name: string }[] | null>(
                appt.appointment_services,
              );
              return (
                <li
                  key={appt.id}
                  className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-surface px-4 text-sm"
                >
                  <span className="truncate font-medium">
                    {lines?.[0]?.service_name ?? "Appointment"}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {formatDistanceToNow(new Date(appt.starts_at), {
                      addSuffix: true,
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title="No recent activity"
            description="Your bookings and tips will show up here."
          />
        )}
      </section>
    </div>
  );
}
