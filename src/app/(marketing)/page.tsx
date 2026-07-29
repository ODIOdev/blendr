import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { PROFESSION_LABELS, type ProfessionType } from "@/types/domain";
import {
  CalendarDays,
  CreditCard,
  MessageSquare,
  Sparkles,
} from "lucide-react";

const professions = Object.entries(PROFESSION_LABELS).slice(0, 8) as [
  ProfessionType,
  string,
][];

const features = [
  {
    icon: CalendarDays,
    title: "Booking that holds",
    body: "Real availability, holds, deposits, and confirmations only after payment clears.",
  },
  {
    icon: CreditCard,
    title: "Payments with Connect",
    body: "Clients pay through Blendr. Studios get paid via Stripe Express with platform fees.",
  },
  {
    icon: MessageSquare,
    title: "Client relationships",
    body: "Profiles, history, tips, reviews, and messages in one calm workspace.",
  },
  {
    icon: Sparkles,
    title: "Built for beauty",
    body: "Unisex by design — barbers, stylists, nail techs, lash artists, and more.",
  },
];

export default function MarketingHomePage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5">
        <Logo variant="full" priority className="w-[140px] sm:w-[180px]" />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/explore">Explore</Link>
          </Button>
          <Button asChild variant="ghost" className="hidden min-h-11 sm:inline-flex">
            <Link href="/auth/sign-in">Sign in</Link>
          </Button>
          <Button asChild className="min-h-11 bg-blue-600 hover:bg-blue-500">
            <Link href="/welcome">Start free</Link>
          </Button>
        </div>
      </header>

      <section className="blendr-gradient text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center rounded-full bg-[var(--highlight)] px-3 py-1 text-xs font-semibold text-navy-950">
              All In One Unisex OS
            </p>
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl lg:text-6xl">
              Book. Get paid. Grow.
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/75 md:text-lg">
              Blendr is the operating system for beauty and wellness studios —
              scheduling, payments, tipping, and clients without the clutter.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="min-h-11 bg-[var(--highlight)] text-navy-950 hover:bg-[#f2ff66]"
              >
                <Link href="/auth/sign-up">Open your studio</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="min-h-11 border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                <Link href="/explore">Find a studio</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-semibold tracking-tight">Built for your craft</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          One platform across professions — not a generic booking widget.
        </p>
        <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {professions.map(([key, label]) => (
            <li
              key={key}
              className="blendr-card px-3 py-3 text-sm font-medium"
            >
              {label}
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">
          Ready when you are
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Create a studio in minutes. Clients can book online the same day.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild className="min-h-11 bg-blue-600">
            <Link href="/welcome">Get started</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/auth/sign-in">I already have an account</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
          <Logo variant="icon" className="h-7 w-7" />
          <div className="flex gap-4">
            <Link href="/legal/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link href="/explore" className="hover:text-foreground">
              Explore
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
