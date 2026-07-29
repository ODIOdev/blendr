export const dynamic = "force-dynamic";

import { BusinessAppLayout } from "@/components/layout/role-layouts";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <BusinessAppLayout>{children}</BusinessAppLayout>;
}
