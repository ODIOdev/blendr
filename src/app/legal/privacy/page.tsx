import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-[var(--blendr-deep)]">
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-4 text-sm text-[var(--blendr-deep)]/70">
        Placeholder privacy policy for Blendr. Replace with counsel-reviewed
        policy before production launch.
      </p>
      <Link href="/welcome" className="mt-8 inline-block text-[var(--blendr-royal)]">
        Back
      </Link>
    </main>
  );
}
