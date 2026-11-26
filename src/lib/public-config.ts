type PublicConfig = {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
  paymentsClientToken?: string;
};

declare global {
  // Loaded synchronously by /runtime-config.js before the application scripts.
  // These values are intentionally public and must never contain server secrets.
  var __NORDVAKT_CONFIG__: PublicConfig | undefined;
}

const buildConfig: PublicConfig = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabasePublishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
    | string
    | undefined,
  paymentsClientToken: import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN as
    | string
    | undefined,
};

function serverValue(key: string): string | undefined {
  const workerBindings = (globalThis as { __env__?: Record<string, string> }).__env__;
  if (workerBindings?.[key]) return workerBindings[key];
  if (typeof process !== "undefined") return process.env?.[key];
  return undefined;
}

export function getPublicConfig(): PublicConfig {
  const runtime = globalThis.__NORDVAKT_CONFIG__;
  return {
    supabaseUrl:
      runtime?.supabaseUrl ??
      serverValue("VITE_SUPABASE_URL") ??
      serverValue("SUPABASE_URL") ??
      buildConfig.supabaseUrl,
    supabasePublishableKey:
      runtime?.supabasePublishableKey ??
      serverValue("VITE_SUPABASE_PUBLISHABLE_KEY") ??
      serverValue("SUPABASE_PUBLISHABLE_KEY") ??
      buildConfig.supabasePublishableKey,
    paymentsClientToken:
      runtime?.paymentsClientToken ??
      serverValue("VITE_PAYMENTS_CLIENT_TOKEN") ??
      serverValue("STRIPE_PUBLIC_KEY") ??
      buildConfig.paymentsClientToken,
  };
}
