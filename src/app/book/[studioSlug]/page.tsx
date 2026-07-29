import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand/logo";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { BookingWizard } from "@/features/bookings/booking-wizard";

export default async function PublicBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ studioSlug: string }>;
  searchParams: Promise<{ canceled?: string }>;
}) {
  const { studioSlug } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const { data: studio } = await supabase
    .from("studios")
    .select("*")
    .eq("slug", studioSlug)
    .eq("is_published", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (!studio) notFound();

  const [
    { data: services },
    { data: staff },
    { data: locations },
    { data: addons },
  ] = await Promise.all([
    supabase
      .from("services")
      .select("*")
      .eq("studio_id", studio.id)
      .eq("is_active", true)
      .eq("is_bookable_online", true)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("staff_profiles")
      .select("id, display_name, is_bookable")
      .eq("studio_id", studio.id)
      .eq("is_bookable", true)
      .is("deleted_at", null),
    supabase
      .from("studio_locations")
      .select("id, name, city, is_primary")
      .eq("studio_id", studio.id)
      .eq("is_active", true)
      .is("deleted_at", null),
    supabase
      .from("service_addons")
      .select("id, name, price_cents, duration_minutes, service_id")
      .eq("studio_id", studio.id)
      .eq("is_active", true),
  ]);

  return (
    <div className="min-h-screen bg-[var(--blendr-light)]">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <BrandLogo variant="icon" className="h-9 w-9" />
          <div className="text-right">
            <p className="text-sm font-semibold text-[var(--blendr-deep)]">
              {studio.name}
            </p>
            <p className="text-xs text-[var(--blendr-deep)]/55">Book with Blendr</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        {query.canceled ? (
          <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Checkout canceled. Your hold was not confirmed — release it or try
            again.
          </p>
        ) : null}

        <div className="blendr-card mb-6 p-5">
          <h1
            className="text-2xl font-semibold text-[var(--blendr-deep)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {studio.name}
          </h1>
          {studio.description ? (
            <p className="mt-2 text-sm text-[var(--blendr-deep)]/65">
              {studio.description}
            </p>
          ) : null}
          <p className="mt-3 text-sm text-[var(--blendr-deep)]/55">
            From{" "}
            {services?.[0]
              ? formatMoney(services[0].price_cents, services[0].currency)
              : "—"}{" "}
            · {studio.timezone}
          </p>
        </div>

        <BookingWizard
          studioId={studio.id}
          studioSlug={studio.slug}
          studioName={studio.name}
          timezone={studio.timezone}
          locations={locations ?? []}
          services={services ?? []}
          addons={addons ?? []}
          staff={staff ?? []}
        />
      </main>
    </div>
  );
}
