import { redirect } from "next/navigation";
import { format } from "date-fns";
import { PageHeader } from "@/components/shared/page-header";
import { ReviewCard } from "@/components/shared/review-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ReviewResponseForm } from "@/features/reviews/response-form";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { listStudioReviews } from "@/features/reviews/actions";
import { rel } from "@/lib/supabase/rel";

export default async function BusinessReviewsPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const { data: reviews, error } = await listStudioReviews(studio.id);

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Client feedback for your studio."
      />
      {error ? (
        <EmptyState title="Couldn’t load reviews" description={error} />
      ) : !reviews.length ? (
        <EmptyState
          title="No reviews yet"
          description="Published client reviews will appear here."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => {
            const client = rel<{ full_name: string } | null>(r.client_profiles);
            const response = rel<{ body: string; updated_at: string } | null>(
              r.review_responses,
            );
            return (
              <div key={r.id} className="space-y-2">
                <ReviewCard
                  author={client?.full_name ?? "Client"}
                  rating={r.rating}
                  body={r.body ?? r.title ?? ""}
                  dateLabel={format(new Date(r.created_at), "MMM d, yyyy")}
                />
                {response ? (
                  <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
                    <p className="font-medium">Studio response</p>
                    <p className="mt-1 text-muted-foreground">{response.body}</p>
                  </div>
                ) : (
                  <ReviewResponseForm reviewId={r.id} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
