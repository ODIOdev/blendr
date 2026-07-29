import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function AuthShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-screen items-center justify-center bg-[var(--blendr-deep)] px-4 py-10 text-white",
        className,
      )}
    >
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}

export function AuthBrandHeader({
  title = "Welcome to Blendr",
  subtitle = "Bookings, clients, and payments in one place.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-8 flex flex-col items-center text-center">
      <Image
        src="/brand/blendr-logo.png"
        alt="Blendr"
        width={220}
        height={110}
        priority
        className="h-auto w-[180px] object-contain brightness-0 invert md:w-[200px]"
      />
      <h1
        className="mt-6 text-2xl font-semibold tracking-tight md:text-3xl"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </h1>
      <p className="mt-2 max-w-sm text-sm text-white/65 md:text-base">{subtitle}</p>
    </div>
  );
}

export function AuthLegalFooter() {
  return (
    <p className="mt-8 text-center text-xs leading-relaxed text-white/45">
      By continuing, you agree to Blendr&apos;s{" "}
      <Link href="/legal/terms" className="underline underline-offset-2 hover:text-white/80">
        Terms of Service
      </Link>{" "}
      and{" "}
      <Link
        href="/legal/privacy"
        className="underline underline-offset-2 hover:text-white/80"
      >
        Privacy Policy
      </Link>
      .
    </p>
  );
}
