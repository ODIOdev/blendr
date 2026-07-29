import { z } from "zod";

/** Treat blank env values as unset so optional fields don't fail min(1). */
function emptyToUndefined(value: unknown) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

const optionalUrl = z.preprocess(
  emptyToUndefined,
  z.string().url().optional(),
);
const optionalNonEmpty = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional(),
);

const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.preprocess(
    emptyToUndefined,
    z.string().url().default("http://localhost:3000"),
  ),
  NEXT_PUBLIC_SUPABASE_URL: z.preprocess(emptyToUndefined, z.string().url()),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(
    emptyToUndefined,
    z.string().min(1),
  ),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optionalNonEmpty,
  NEXT_PUBLIC_POSTHOG_KEY: optionalNonEmpty,
  NEXT_PUBLIC_POSTHOG_HOST: optionalUrl,
  NEXT_PUBLIC_SENTRY_DSN: optionalNonEmpty,
});

const serverSchema = publicSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(emptyToUndefined, z.string().min(1)),
  STRIPE_SECRET_KEY: z.preprocess(emptyToUndefined, z.string().min(1)),
  STRIPE_WEBHOOK_SECRET: optionalNonEmpty,
  STRIPE_CONNECT_WEBHOOK_SECRET: optionalNonEmpty,
  /** Platform fee in basis points (500 = 5%). Derived from STRIPE_PLATFORM_FEE_PERCENT when set. */
  STRIPE_PLATFORM_FEE_BPS: z.coerce
    .number()
    .int()
    .min(0)
    .max(10_000)
    .default(500),
  STRIPE_PLATFORM_FEE_PERCENT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0).max(100).optional(),
  ),
  RESEND_API_KEY: optionalNonEmpty,
  RESEND_FROM_EMAIL: optionalNonEmpty,
  TWILIO_ACCOUNT_SID: optionalNonEmpty,
  TWILIO_AUTH_TOKEN: optionalNonEmpty,
  TWILIO_PHONE_NUMBER: optionalNonEmpty,
  /** @deprecated Prefer TWILIO_PHONE_NUMBER */
  TWILIO_FROM_NUMBER: optionalNonEmpty,
  SENTRY_DSN: optionalNonEmpty,
  SENTRY_AUTH_TOKEN: optionalNonEmpty,
  CRON_SECRET: optionalNonEmpty,
});

export type PublicEnv = z.infer<typeof publicSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;

const devPlaceholders: PublicEnv = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-anon-key",
};

function isBuildPhase() {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build"
  );
}

function isDevLooseMode() {
  return (
    process.env.NODE_ENV !== "production" ||
    isBuildPhase() ||
    process.env.BLENDR_ALLOW_MISSING_ENV === "1"
  );
}

function resolvePlatformFeeBps(): number {
  const percentRaw = process.env.STRIPE_PLATFORM_FEE_PERCENT;
  if (percentRaw != null && percentRaw !== "") {
    const percent = Number(percentRaw);
    if (!Number.isNaN(percent)) {
      return Math.round(percent * 100);
    }
  }
  const bpsRaw = process.env.STRIPE_PLATFORM_FEE_BPS;
  if (bpsRaw != null && bpsRaw !== "") {
    const bps = Number(bpsRaw);
    if (!Number.isNaN(bps)) return Math.round(bps);
  }
  return 500; // 5%
}

function resolveTwilioFrom(): string | undefined {
  return (
    emptyToUndefined(process.env.TWILIO_PHONE_NUMBER) ||
    emptyToUndefined(process.env.TWILIO_FROM_NUMBER) ||
    undefined
  ) as string | undefined;
}

function publicEnvInput() {
  return {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  };
}

function readPublicEnv(): PublicEnv {
  const parsed = publicSchema.safeParse(publicEnvInput());

  if (!parsed.success) {
    if (isDevLooseMode()) {
      console.warn(
        "[blendr] Missing public env vars — using local placeholders. Fill .env.local (Supabase / Stripe) for real data.",
      );
      return {
        ...devPlaceholders,
        NEXT_PUBLIC_APP_URL:
          emptyToUndefined(process.env.NEXT_PUBLIC_APP_URL) ??
          devPlaceholders.NEXT_PUBLIC_APP_URL,
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: emptyToUndefined(
          process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
        ) as string | undefined,
        NEXT_PUBLIC_POSTHOG_KEY: emptyToUndefined(
          process.env.NEXT_PUBLIC_POSTHOG_KEY,
        ) as string | undefined,
        NEXT_PUBLIC_POSTHOG_HOST: emptyToUndefined(
          process.env.NEXT_PUBLIC_POSTHOG_HOST,
        ) as string | undefined,
        NEXT_PUBLIC_SENTRY_DSN: emptyToUndefined(
          process.env.NEXT_PUBLIC_SENTRY_DSN,
        ) as string | undefined,
      };
    }
    throw new Error(
      `Invalid public environment variables: ${parsed.error.message}`,
    );
  }

  return parsed.data;
}

export function getPublicEnv(): PublicEnv {
  return readPublicEnv();
}

/** True when real Supabase credentials are configured (not placeholders). */
export function isSupabaseConfigured(): boolean {
  const url = emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return false;
  return !String(url).includes("placeholder.supabase.co");
}

export function getServerEnv(): ServerEnv {
  const twilioFrom = resolveTwilioFrom();
  const feeBps = resolvePlatformFeeBps();

  const parsed = serverSchema.safeParse({
    ...publicEnvInput(),
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_CONNECT_WEBHOOK_SECRET: process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
    STRIPE_PLATFORM_FEE_BPS: feeBps,
    STRIPE_PLATFORM_FEE_PERCENT: process.env.STRIPE_PLATFORM_FEE_PERCENT,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
    TWILIO_PHONE_NUMBER: twilioFrom,
    TWILIO_FROM_NUMBER: twilioFrom,
    SENTRY_DSN: process.env.SENTRY_DSN,
    SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
    CRON_SECRET: process.env.CRON_SECRET,
  });

  if (!parsed.success) {
    if (isDevLooseMode()) {
      console.warn(
        "[blendr] Missing server env vars — using local placeholders.",
      );
      return {
        ...getPublicEnv(),
        SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
        STRIPE_SECRET_KEY: "sk_test_placeholder",
        STRIPE_PLATFORM_FEE_BPS: feeBps,
        STRIPE_PLATFORM_FEE_PERCENT: 5,
        TWILIO_PHONE_NUMBER: twilioFrom,
        TWILIO_FROM_NUMBER: twilioFrom,
      };
    }
    throw new Error(
      `Invalid server environment variables: ${parsed.error.message}`,
    );
  }

  return parsed.data;
}

/** Twilio From number (E.164). Prefers TWILIO_PHONE_NUMBER. */
export function getTwilioFromNumber(): string | undefined {
  const env = getServerEnv();
  return env.TWILIO_PHONE_NUMBER ?? env.TWILIO_FROM_NUMBER;
}

export function tryGetPublicEnv(): PublicEnv | null {
  try {
    return getPublicEnv();
  } catch {
    return null;
  }
}
