import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AddTipScreen } from "@/features/payments/add-tip-screen";
import { rel } from "@/lib/supabase/rel";

export default async function TipPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { user } = await requireUser();
  const { appointmentId } = await params;
  const supabase = await createClient();

  const { data: appt } = await supabase
    .from("appointments")
    .select("id, total_cents, currency, client_profiles(user_id)")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appt) notFound();

  const client = rel<{ user_id: string | null } | null>(appt.client_profiles);
  if (client?.user_id && client.user_id !== user.id) {
    redirect("/client");
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <div className="blendr-card p-6">
        <AddTipScreen
          appointmentId={appt.id}
          baseAmountCents={appt.total_cents ?? 0}
          currency={appt.currency}
        />
      </div>
    </main>
  );
}
