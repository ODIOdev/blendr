import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-[var(--blendr-deep)]">
      <h1 className="text-3xl font-semibold">Terms of Service</h1>
      <p className="mt-4 text-sm text-[var(--blendr-deep)]/70">
        Placeholder terms for Blendr. Replace with counsel-reviewed terms before
        production launch.
      </p>
      <Link href="/welcome" className="mt-8 inline-block text-[var(--blendr-royal)]">
        Back
      </Link>
    </main>
  );
}
