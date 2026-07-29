import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  variant?: "full" | "icon";
  className?: string;
  href?: string | null;
  priority?: boolean;
};

/** Blendr logo artwork — do not recreate as text. */
export function Logo({
  variant = "full",
  className,
  href = "/",
  priority,
}: LogoProps) {
  const content =
    variant === "icon" ? (
      <Image
        src="/brand/blendr-icon.png"
        alt="Blendr"
        width={40}
        height={40}
        className={cn("h-9 w-9 object-contain", className)}
        priority={priority}
      />
    ) : (
      <Image
        src="/brand/blendr-logo.png"
        alt="Blendr"
        width={220}
        height={110}
        className={cn(
          "h-auto w-[140px] object-contain sm:w-[180px]",
          className,
        )}
        priority={priority}
      />
    );

  if (href === null) return content;

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      {content}
    </Link>
  );
}

/** @deprecated Use Logo */
export const BrandLogo = Logo;
