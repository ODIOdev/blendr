import { format } from "date-fns";
import { PageHeader } from "@/components/shared/page-header";
import { ReviewCard } from "@/components/shared/review-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ReviewForm } from "@/features/reviews/review-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rel } from "@/lib/supabase/rel";

export default async function ClientReviewsPage() {
  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: clientProfile } = await supabase
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const [{ data: reviews }, { data: completed }] = await Promise.all([
    clientProfile
      ? supabase
          .from("reviews")
          .select("*, studios(name)")
          .eq("client_profile_id", clientProfile.id)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    clientProfile
      ? supabase
          .from("appointments")
          .select("id, starts_at, studios(name), appointment_services(service_name)")
          .eq("client_profile_id", clientProfile.id)
          .eq("status", "completed")
          .is("deleted_at", null)
          .order("starts_at", { ascending: false })
          .limit(5)
      : Promise.resolve({ data: [] }),
  ]);

  const reviewedIds = new Set((reviews ?? []).map((r) => r.appointment_id));
  const pendingReview = (completed ?? []).find(
    (a) => a.id && !reviewedIds.has(a.id),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reviews"
        description="Share feedback on completed visits."
      />

      {pendingReview ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Leave a review
          </h2>
          <p className="mb-3 text-sm text-muted-foreground">
            {rel<{ name: string } | null>(pendingReview.studios)?.name} ·{" "}
            {format(new Date(pendingReview.starts_at), "MMM d, yyyy")}
          </p>
          <ReviewForm appointmentId={pendingReview.id} />
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Your reviews
        </h2>
        {reviews?.length ? (
          <div className="space-y-3">
            {reviews.map((r) => (
              <ReviewCard
                key={r.id}
                author={rel<{ name: string } | null>(r.studios)?.name ?? "Studio"}
                rating={r.rating}
                body={r.body ?? r.title ?? ""}
                dateLabel={format(new Date(r.created_at), "MMM d, yyyy")}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No reviews yet"
            description="After a completed appointment, you can leave a rating here."
          />
        )}
      </section>
    </div>
  );
}
