"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import {
  isNavActive,
  navForRole,
  type AppRole,
} from "@/components/navigation/nav-config";

export function DesktopSidebar({
  role,
  title,
}: {
  role: AppRole;
  title?: string;
}) {
  const pathname = usePathname();
  const items = navForRole(role).filter((item) => item.href !== "/business/more");

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-navy-900 text-white lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
        <Logo variant="icon" href={`/${role === "admin" ? "admin" : role}`} className="h-8 w-8" />
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-[0.12em] text-white/50">
            Blendr
          </p>
          {title ? (
            <p className="truncate text-sm font-semibold">{title}</p>
          ) : null}
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Sidebar">
        <ul className="space-y-0.5">
          {items.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-blue-500 text-white"
                      : "text-white/70 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
