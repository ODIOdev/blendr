import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { ReceiptScreen } from "@/features/payments/status-receipt";
import { rel } from "@/lib/supabase/rel";

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const supabase = await createClient();

  const { data: payment } = await supabase
    .from("payment_intents")
    .select("*, studios(name)")
    .eq("id", id)
    .maybeSingle();

  if (!payment) notFound();

  const studio = rel<{ name: string } | null>(payment.studios);

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <ReceiptScreen
        receipt={{
          id: payment.id,
          studioName: studio?.name ?? "Blendr studio",
          amountCents: payment.amount_cents,
          applicationFeeCents: payment.application_fee_cents,
          currency: payment.currency,
          status: payment.status,
          kind: payment.kind,
          createdAt: payment.created_at,
          appointmentId: payment.appointment_id,
        }}
      />
    </main>
  );
}
