import { PageHeader } from "@/components/shared/page-header";
import { ScreenState } from "@/components/shared/screen-state";
import { Button } from "@/components/ui/button";
import Link from "next/link";

/** Lightweight placeholder screen used while feature data is wired. */
export function PlaceholderScreen({
  title,
  description,
  emptyTitle,
  emptyDescription,
  actionHref,
  actionLabel,
  children,
}: {
  title: string;
  description?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  actionHref?: string;
  actionLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      {children ? (
        children
      ) : (
        <ScreenState
          empty
          emptyTitle={emptyTitle ?? `No ${title.toLowerCase()} yet`}
          emptyDescription={
            emptyDescription ??
            "This screen is ready. Content appears here when data is available."
          }
          emptyAction={
            actionHref ? (
              <Button asChild className="min-h-11 bg-blue-600">
                <Link href={actionHref}>{actionLabel ?? "Get started"}</Link>
              </Button>
            ) : undefined
          }
        >
          {null}
        </ScreenState>
      )}
    </>
  );
}
