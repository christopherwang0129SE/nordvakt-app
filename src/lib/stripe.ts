import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { getPublicConfig } from "@/lib/public-config";

export type StripeEnv = "sandbox" | "live";

function clientToken(): string | undefined {
  return getPublicConfig().paymentsClientToken;
}

export function isPaymentsConfigured(): boolean {
  return (
    clientToken()?.startsWith("pk_test_") === true ||
    clientToken()?.startsWith("pk_live_") === true
  );
}

function paymentsEnvironment(): StripeEnv {
  const token = clientToken();
  if (token?.startsWith("pk_test_")) return "sandbox";
  if (token?.startsWith("pk_live_")) return "live";
  throw new Error(
    "Payments are not configured for this build. Complete go-live to enable production checkout.",
  );
}

let stripePromise: Promise<Stripe | null> | null = null;

export function getStripe(): Promise<Stripe | null> {
  // When payments aren't configured, resolve to null instead of throwing —
  // this runs at render time (useMemo) and must not crash the page.
  if (!isPaymentsConfigured()) return Promise.resolve(null);
  if (!stripePromise) {
    stripePromise = loadStripe(clientToken() as string);
  }
  return stripePromise;
}

export function getStripeEnvironment(): StripeEnv {
  return paymentsEnvironment();
}
