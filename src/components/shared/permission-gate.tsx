import { EmptyState } from "@/components/shared/empty-state";
import { ShieldOff } from "lucide-react";

export function PermissionGate({
  allowed,
  children,
  fallback,
  title = "Access restricted",
  description = "You don’t have permission to view this area.",
}: {
  allowed: boolean;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  title?: string;
  description?: string;
}) {
  if (allowed) return <>{children}</>;
  if (fallback) return <>{fallback}</>;
  return (
    <EmptyState
      title={title}
      description={description}
      icon={<ShieldOff className="h-5 w-5" />}
    />
  );
}
