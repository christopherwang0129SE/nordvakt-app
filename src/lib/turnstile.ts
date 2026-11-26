const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

export function isTurnstileConfigured(): boolean {
  return Boolean(siteKey);
}

export function getTurnstileSiteKey(): string | undefined {
  return siteKey;
}
