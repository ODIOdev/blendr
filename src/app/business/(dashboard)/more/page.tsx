import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { businessNav } from "@/components/navigation/nav-config";
import { cn } from "@/lib/utils";

export default function MorePage() {
  const items = businessNav.filter((i) => i.more);
  return (
    <>
      <PageHeader title="More" description="Studio tools and settings." />
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "blendr-card flex min-h-14 items-center gap-3 p-4 transition-colors hover:border-blue-500/40",
                )}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-medium">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
