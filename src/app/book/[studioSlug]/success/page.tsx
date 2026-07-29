import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default async function BookingSuccessPage({
  params,
}: {
  params: Promise<{ studioSlug: string }>;
}) {
  const { studioSlug } = await params;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--blendr-light)] px-4">
      <div className="blendr-card w-full max-w-md p-8 text-center">
        <BrandLogo variant="icon" className="mx-auto h-12 w-12" />
        <h1 className="mt-5 text-2xl font-semibold text-[var(--blendr-deep)]">
          Payment received
        </h1>
        <p className="mt-2 text-sm text-[var(--blendr-deep)]/65">
          Stripe is confirming your booking. You&apos;ll get an email when the
          appointment is confirmed.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button asChild className="bg-[var(--blendr-royal)]">
            <Link href="/client">Go to my appointments</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/book/${studioSlug}`}>Book another</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
