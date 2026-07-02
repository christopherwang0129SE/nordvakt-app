import { serverEnv } from "@/lib/env.server";

// Guard and degrade: until TURNSTILE_SECRET_KEY is set, this is a no-op so
// merging doesn't change behavior. Create a widget in the Cloudflare Turnstile
// dashboard, then set TURNSTILE_SECRET_KEY (server) and VITE_TURNSTILE_SITE_KEY
// (client) to activate.
export async function verifyTurnstile(token: string | undefined): Promise<void> {
  const secret = serverEnv("TURNSTILE_SECRET_KEY");
  if (!secret) return;

  if (!token) {
    throw new Error("Verification challenge missing. Please refresh and try again.");
  }

  const body = new URLSearchParams({ secret, response: token });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    console.error("Turnstile siteverify request failed", res.status);
    throw new Error("Could not verify challenge. Please try again.");
  }

  const result = (await res.json()) as { success: boolean };
  if (!result.success) {
    throw new Error("Verification failed. Please try again.");
  }
}
