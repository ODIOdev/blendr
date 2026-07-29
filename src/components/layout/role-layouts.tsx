import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { requireUser, requireRole } from "@/lib/auth";
import { getOwnedStudio, getStaffStudio } from "@/features/studios/queries";

async function shellUser() {
  const { user, profile } = await requireUser();
  return {
    user,
    name: profile.full_name ?? user.email?.split("@")[0] ?? null,
    email: user.email ?? profile.email ?? null,
  };
}

export async function ClientAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { name, email } = await shellUser();
  return (
    <AppShell role="client" title="Client" userName={name} userEmail={email}>
      {children}
    </AppShell>
  );
}

export async function BusinessAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { name, email } = await shellUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");
  return (
    <AppShell
      role="business"
      title={studio.name}
      userName={name}
      userEmail={email}
    >
      {children}
    </AppShell>
  );
}

export async function StaffAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { name, email } = await shellUser();
  const staffCtx = await getStaffStudio();
  if (!staffCtx) redirect("/onboarding");

  return (
    <AppShell
      role="staff"
      title={staffCtx.studio.name}
      userName={name}
      userEmail={email}
    >
      {children}
    </AppShell>
  );
}

export async function AdminAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireRole("platform_admin");
  return (
    <AppShell
      role="admin"
      title="Admin"
      userName={
        session.profile.full_name ??
        session.user.email?.split("@")[0] ??
        null
      }
      userEmail={session.user.email ?? session.profile.email ?? null}
    >
      {children}
    </AppShell>
  );
}
