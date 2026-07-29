import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

/** Helper for consistent loading / empty / error / populated screens. */
export function ScreenState({
  loading,
  error,
  empty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}: {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState description={error} />;
  if (empty) {
    return (
      <EmptyState
        title={emptyTitle ?? "Nothing here yet"}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }
  return <>{children}</>;
}
