import Stripe from "stripe";
import { getServerEnv } from "@/lib/env";

let stripeSingleton: Stripe | null = null;

export function getStripe(): Stripe {
  if (stripeSingleton) return stripeSingleton;

  const env = getServerEnv();
  stripeSingleton = new Stripe(env.STRIPE_SECRET_KEY, {
    typescript: true,
  });

  return stripeSingleton;
}
