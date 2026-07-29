"use client";

import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AvatarMenu } from "@/components/shared/avatar-menu";
import { RoleSwitcher } from "@/components/shared/role-switcher";
import { MobileDrawer } from "@/components/shared/mobile-drawer";
import { Button } from "@/components/ui/button";
import { navForRole, type AppRole } from "@/components/navigation/nav-config";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isNavActive } from "@/components/navigation/nav-config";

export function TopHeader({
  role,
  title,
  userName,
  userEmail,
}: {
  role: AppRole;
  title?: string;
  userName?: string | null;
  userEmail?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const drawerItems = navForRole(role).filter(
    (item) => item.href !== "/business/more",
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="flex h-14 items-center gap-3 px-4 lg:h-16 lg:px-6">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="tap-target lg:hidden"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-3 lg:hidden">
          <Logo variant="icon" href={`/${role}`} className="h-8 w-8" />
          {title ? (
            <p className="truncate text-sm font-semibold text-foreground">
              {title}
            </p>
          ) : null}
        </div>

        <div className="ml-auto hidden items-center gap-3 lg:flex">
          {title ? (
            <p className="mr-2 text-sm font-medium text-muted-foreground">
              {title}
            </p>
          ) : null}
          <RoleSwitcher currentRole={role} />
          <AvatarMenu name={userName} email={userEmail} role={role} />
        </div>

        <div className="ml-auto lg:hidden">
          <AvatarMenu name={userName} email={userEmail} role={role} />
        </div>
      </div>

      <MobileDrawer open={open} onOpenChange={setOpen} title="Menu">
        <div className="mb-4">
          <RoleSwitcher currentRole={role} />
        </div>
        <ul className="space-y-1">
          {drawerItems.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                    active
                      ? "bg-blue-100 text-blue-600"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </MobileDrawer>
    </header>
  );
}
