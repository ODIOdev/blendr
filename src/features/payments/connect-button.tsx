"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { startConnectOnboarding } from "@/features/payments/actions";
import { toast } from "sonner";

export function ConnectButton({ studioId }: { studioId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      disabled={pending}
      className="bg-[var(--blendr-royal)]"
      onClick={() => {
        startTransition(async () => {
          const result = await startConnectOnboarding(studioId);
          if ("error" in result && result.error) {
            toast.error(String(result.error));
            return;
          }
          if (result.url) {
            window.location.href = result.url;
          }
        });
      }}
    >
      {pending ? "Opening Stripe…" : "Continue Stripe onboarding"}
    </Button>
  );
}
