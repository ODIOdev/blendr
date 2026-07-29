import { PlaceholderScreen } from "@/components/shared/placeholder-screen";

export default function Page() {
  return (
    <PlaceholderScreen
      title="Subscription"
      description="Manage your Blendr plan."
      emptyTitle="No subscription yet"
      emptyDescription="Content will appear here when available."
      actionHref="/business/settings"
      actionLabel="Open settings"
    />
  );
}
