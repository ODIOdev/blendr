import { PlaceholderScreen } from "@/components/shared/placeholder-screen";

export default function Page() {
  return (
    <PlaceholderScreen
      title="Explore"
      description="Discover studios and services near you."
      emptyTitle="No explore yet"
      emptyDescription="Content will appear here when available."
      actionHref="/client/search"
      actionLabel="Search"
    />
  );
}
