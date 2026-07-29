"use client";

import Link from "next/link";
import { Building2, Shield, User, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppRole } from "@/components/navigation/nav-config";
import { cn } from "@/lib/utils";

const roles: {
  role: AppRole;
  label: string;
  href: string;
  icon: typeof User;
}[] = [
  { role: "client", label: "Client", href: "/client", icon: User },
  { role: "business", label: "Business", href: "/business", icon: Building2 },
  { role: "staff", label: "Staff", href: "/staff", icon: UserRound },
  { role: "admin", label: "Admin", href: "/admin", icon: Shield },
];

export function RoleSwitcher({
  currentRole,
  allowed,
  className,
}: {
  currentRole: AppRole;
  allowed?: AppRole[];
  className?: string;
}) {
  const options = roles.filter(
    (r) => !allowed || allowed.includes(r.role),
  );
  const current = options.find((r) => r.role === currentRole) ?? options[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("min-h-11 gap-2", className)}
        >
          {current ? <current.icon className="h-4 w-4" /> : null}
          {current?.label ?? "Role"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map((r) => (
          <DropdownMenuItem key={r.role} asChild>
            <Link href={r.href} className="flex items-center gap-2">
              <r.icon className="h-4 w-4" />
              {r.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
