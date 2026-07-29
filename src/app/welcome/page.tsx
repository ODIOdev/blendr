import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthLegalFooter } from "@/features/auth/auth-shell";

export default function WelcomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--blendr-deep)] px-4 py-12 text-white">
      <div className="w-full max-w-md text-center">
        <Image
          src="/brand/blendr-logo.png"
          alt="Blendr"
          width={220}
          height={110}
          priority
          className="mx-auto h-auto w-[200px] object-contain brightness-0 invert md:w-[220px]"
        />
        <h1
          className="mt-8 text-3xl font-semibold tracking-tight md:text-4xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Welcome to Blendr
        </h1>
        <p className="mt-3 text-base text-white/65">
          Bookings, clients, and payments in one place.
        </p>

        <div className="mt-10 space-y-3">
          <Button
            asChild
            className="h-12 w-full rounded-xl bg-white text-[var(--blendr-deep)] hover:bg-white/90"
          >
            <Link href="/auth">Get started</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-12 w-full rounded-xl border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <Link href="/auth/sign-in">I already have an account</Link>
          </Button>
        </div>

        <AuthLegalFooter />
      </div>
    </div>
  );
}
