export const dynamic = "force-dynamic";

import { AdminAppLayout } from "@/components/layout/role-layouts";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminAppLayout>{children}</AdminAppLayout>;
}
