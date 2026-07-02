# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## Project

**Nordvakt** — a marketing + signup/checkout site for a phishing-simulation
security-awareness training product aimed at EU SMEs. Originally generated with
Lovable, now **decoupled from Lovable** — runs and deploys standalone.

- **Framework:** TanStack Start (SSR) + TanStack Router, React 19, Vite 8 (rolldown).
- **Styling:** Tailwind CSS v4 + Radix UI primitives (shadcn-style components in `src/components/ui`).
- **Backend:** Supabase (Postgres + RLS). Server logic lives in TanStack server
  functions, not Supabase Edge Functions.
- **Payments:** Stripe — called **directly** (`api.stripe.com`), no gateway. Server
  uses the Stripe **secret** key; client uses the **publishable** key.
- **Email:** Resend (verification codes, invoices).
- **Build/deploy:** Vite + Nitro (Cloudflare Workers preset) → `.output/`, shipped with
  `wrangler` (see `wrangler.toml`).
- **Package manager:** Bun (`bun.lock`). `bunfig.toml` enforces a 24h supply-chain
  release-age guard — do not weaken it; confirm with the user before adding any
  `minimumReleaseAgeExcludes` entry.
- **No Lovable dependency.** `vite.config.ts` uses stock TanStack Start plugins
  directly. Do not re-introduce `@lovable.dev/*` packages or the connector gateway.

## Commands

```bash
bun install            # install deps (use --frozen-lockfile in CI / clean installs)
bun run dev            # Vite dev server — port 8080, falls back to 8081 if taken
bun run build          # Nitro Cloudflare build → .output/
bunx wrangler deploy   # deploy the built Worker (after bun run build)
bun run lint           # eslint
bun run format         # prettier --write .
```

## Architecture notes

- **Server/client boundary is load-bearing.** `*.server.ts` files and code inside a
  `createServerFn().handler()` run server-only and are tree-shaken from the client
  bundle. `*.functions.ts` and route files ship to the client — never import a
  `.server.ts` module at their top level; import it lazily inside the handler:
  `const { supabaseAdmin } = await import("@/integrations/supabase/client.server")`.
- **Two Supabase clients:** `client.ts` (anon/publishable, browser) and
  `client.server.ts` (service-role, bypasses RLS — server only, never expose).
- **Auth:** `attachSupabaseAuth` (client middleware) attaches the bearer token;
  `requireSupabaseAuth` (server middleware) validates it.
- **Migrations:** `supabase/migrations`. Every table has RLS enabled; public forms
  grant `INSERT` to `anon`, sensitive tables (`email_verifications`, `orders`) are
  service-role only.
- **Error handling:** `src/server.ts` wraps SSR to render a friendly error page;
  `src/lib/error-capture.ts` recovers stacks h3 would otherwise swallow.
- **Render-time safety:** never throw at render for an unconfigured optional feature —
  it takes down the whole SSR route via the error boundary. Guard and degrade instead
  (see `src/lib/stripe.ts` `isPaymentsConfigured()` / `getStripe()` returning `null`).

## Environment variables

Local secrets live in a `.env` file (gitignored via `.env*`). This repo also ships an
`env` file (no dot) that Vite does NOT auto-load — copy it: `cp env .env`.

| Variable | Side | Required for |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | server | DB writes / admin |
| `SUPABASE_PUBLISHABLE_KEY` | server | auth middleware |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | client | browser Supabase client |
| `RESEND_API_KEY` | server | email verification + invoices |
| `VITE_PAYMENTS_CLIENT_TOKEN` (`pk_test_`/`pk_live_`) | client | enables the card-payment UI |
| `STRIPE_SANDBOX_API_KEY` / `STRIPE_RESTRICTED_SECRET_KEY` | server | creating checkout sessions — Stripe **secret/restricted** keys (`sk_test_…` / `rk_live_…`), called directly |
| `PAYMENTS_SANDBOX_WEBHOOK_SECRET` / `PAYMENTS_LIVE_WEBHOOK_SECRET` | server | webhook signature verification |
| `COMPANY_*`, `INVOICE_*` | server | invoice HTML email details (seller block, bank/IBAN) |
| `TURNSTILE_SECRET_KEY` | server | verifies Turnstile tokens in `requestEmailCode`/`submitSignup`/`submitContact`. Unset = verification is skipped (guard-and-degrade) |
| `VITE_TURNSTILE_SITE_KEY` | client | renders the Turnstile widget. Unset = widget doesn't render |

Card checkout needs **both** the publishable key (client) **and** the secret/server
keys. The publishable key alone only un-hides the card UI. Invoice/bank-transfer flow
needs no Stripe keys.

## Server env access (Cloudflare Workers gotcha)

With `nodejs_compat` enabled, Cloudflare provides a **native `process` object whose
`process.env` is empty at runtime** — it overrides unenv's polyfill. Nitro instead puts
the Worker's secrets/vars on `globalThis.__env__` at request time. So server-side code
must NOT read `process.env.FOO` directly; use the `serverEnv()` helper in
`src/lib/env.server.ts` (reads `globalThis.__env__` first, falls back to `process.env`
for local dev). All `.server.ts` / `*.functions.ts` server code goes through it.

## Deploy & build-time env (IMPORTANT — two pipelines)

There are **two deploy paths to the same Worker** (`strawberry`, account
`11b6a548…`), and either can win:

1. **Manual:** `bun run build` (in WSL, with local `.env`) → `wrangler deploy` from
   `.output/server` using the committed root `wrangler.toml` (pins name + account).
2. **GitHub auto-deploy:** Cloudflare **Workers Builds** rebuilds + deploys on every
   push to `master`, ~1 min later. It will silently overwrite a manual deploy.

**Critical:** `VITE_*` client values (`VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_PAYMENTS_CLIENT_TOKEN`) are baked into the
**browser bundle at build time** — they are NOT the same as the runtime Worker secrets.
Both pipelines must have them:
- Manual build gets them from local `.env`.
- **Workers Builds gets them from its own *Build* variables** (dashboard → Worker →
  Settings → Build → Variables and Secrets — a section separate from runtime secrets).
  If these are missing, CI ships a bundle with empty `import.meta.env.VITE_*` and the
  browser Supabase client throws "Missing Supabase environment variable(s)…", even
  though the runtime secrets are all present. The values are public (anon key, publishable
  Stripe key, project URL), so they live as plain build variables, not secrets.

Runtime secrets (service-role key, Stripe secret/restricted key, Resend, `COMPANY_*`,
`INVOICE_*`) are set once as Worker secrets and **persist across deploys** — `wrangler
deploy` does not wipe them.

Deploy must use Node, not Bun (`wrangler` rejects the Bun runtime):

```bash
wsl.exe -d Ubuntu-20.04 -e bash -lc 'export NVM_DIR="$HOME/.nvm" && source "$NVM_DIR/nvm.sh" && nvm use 22 && export CLOUDFLARE_API_TOKEN=… && cd ~/github/Strawberry/.output/server && npx wrangler deploy --config wrangler.json'
```

## Environment: WSL (IMPORTANT)

This project lives on the **WSL (Ubuntu) ext4 filesystem**, accessed from Windows via
the `\\wsl.localhost\Ubuntu-20.04\...` (9P) share. **Do not run the Node/Bun toolchain
from Windows against that share** — it fails in non-obvious ways:

- Windows `bun install` over 9P corrupts `node_modules` ("could not open bin metadata
  file").
- Vite/rolldown can't resolve package entries over UNC paths ("Failed to resolve entry
  for package ...") even when the files are intact.

**Always run the toolchain inside WSL**, on the native filesystem:

```bash
# Bun is installed at ~/.bun/bin/bun inside the distro.
wsl.exe -d Ubuntu-20.04 -e bash -lc 'cd ~/github/Strawberry && export PATH="$HOME/.bun/bin:$PATH" && bun install --frozen-lockfile'
wsl.exe -d Ubuntu-20.04 -e bash -lc 'cd ~/github/Strawberry && export PATH="$HOME/.bun/bin:$PATH" && bun run dev'
```

Directives for Claude when the user is on this WSL setup:

- Run **all** `bun`/`vite`/`node` commands through `wsl.exe -d Ubuntu-20.04 -e bash -lc '...'`,
  not the Windows MSYS/git-bash shell. Prefix with `export PATH="$HOME/.bun/bin:$PATH"`.
- Reference the project by its WSL path (`~/github/Strawberry` or
  `/home/shuhia/github/Strawberry`), not the `\\wsl.localhost` UNC path, when executing.
- If `node_modules` was created by Windows bun, delete it (`rm -rf node_modules`) and
  reinstall inside WSL before running anything.
- The dev server binds inside WSL but **WSL2 forwards `localhost`**, so
  `http://localhost:8081/` opens directly in a Windows browser — no port mapping needed.
- File editing tools (Read/Edit/Write) work fine against the `\\wsl.localhost` path; only
  the **execution** of the JS toolchain must happen inside WSL.
