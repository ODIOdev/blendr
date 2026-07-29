import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { TopHeader } from "@/components/layout/top-header";
import type { AppRole } from "@/components/navigation/nav-config";
import { cn } from "@/lib/utils";

export function AppShell({
  role,
  title,
  userName,
  userEmail,
  children,
  className,
}: {
  role: AppRole;
  title?: string;
  userName?: string | null;
  userEmail?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex min-h-dvh bg-background">
      <DesktopSidebar role={role} title={title} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          role={role}
          title={title}
          userName={userName}
          userEmail={userEmail}
        />
        <main
          className={cn(
            "mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-8 lg:pb-8",
            className,
          )}
        >
          {children}
        </main>
        <MobileBottomNav role={role} />
      </div>
    </div>
  );
}

/** Back-compat wrapper used by older pages */
export function DashboardShell({
  title,
  children,
  activePath,
  nav: _nav,
}: {
  title: string;
  nav: { href: string; label: string }[];
  children: React.ReactNode;
  activePath: string;
}) {
  const role: AppRole = activePath.startsWith("/admin")
    ? "admin"
    : activePath.startsWith("/staff")
      ? "staff"
      : activePath.startsWith("/business")
        ? "business"
        : "client";

  return (
    <AppShell role={role} title={title}>
      {children}
    </AppShell>
  );
}
