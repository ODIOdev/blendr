import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export function OnboardingLayout({
  children,
  step,
  totalSteps,
  title,
  description,
  className,
}: {
  children: React.ReactNode;
  step?: number;
  totalSteps?: number;
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-6 sm:px-6">
        <div className="mb-8 flex items-center justify-between">
          <Logo variant="icon" className="h-9 w-9" />
          {step != null && totalSteps != null ? (
            <p className="text-xs font-medium text-muted-foreground">
              Step {step} of {totalSteps}
            </p>
          ) : null}
        </div>
        {(title || description) && (
          <div className="mb-6">
            {title ? (
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
            ) : null}
            {description ? (
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
        )}
        <div className={cn("flex-1", className)}>{children}</div>
      </div>
    </div>
  );
}
