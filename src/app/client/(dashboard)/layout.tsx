export const dynamic = "force-dynamic";

import { ClientAppLayout } from "@/components/layout/role-layouts";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ClientAppLayout>{children}</ClientAppLayout>;
}
