import { PlaceholderScreen } from "@/components/shared/placeholder-screen";

export default function Page() {
  return (
    <PlaceholderScreen
      title="Staff"
      description="Team members and bookable providers."
      emptyTitle="No staff yet"
      emptyDescription="Content will appear here when available."
      actionHref="/business/staff"
      actionLabel="Invite staff"
    />
  );
}
