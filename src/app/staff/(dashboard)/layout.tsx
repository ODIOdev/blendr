export const dynamic = "force-dynamic";

import { StaffAppLayout } from "@/components/layout/role-layouts";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <StaffAppLayout>{children}</StaffAppLayout>;
}
