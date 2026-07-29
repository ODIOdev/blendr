"use client";

import { useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { publishStudio } from "@/features/bookings/actions";
import { toast } from "sonner";

export function PublishToggle({
  studioId,
  isPublished,
}: {
  studioId: string;
  isPublished: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <Switch
        id="publish"
        disabled={pending}
        checked={isPublished}
        onCheckedChange={(checked) => {
          startTransition(async () => {
            const result = await publishStudio(studioId, checked);
            if (result.error) {
              toast.error(result.error);
              return;
            }
            toast.success(checked ? "Studio published" : "Studio unpublished");
          });
        }}
      />
      <Label htmlFor="publish">{isPublished ? "Published" : "Draft"}</Label>
    </div>
  );
}
