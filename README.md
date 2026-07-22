# Nordvakt

Marketing + signup/checkout site for a **phishing-simulation security-awareness
training** product aimed at EU SMEs. Server-side rendered, runs and deploys
standalone (originally generated with Lovable, now fully decoupled).

> Live (production Worker): `https://nordvakt.<your-subdomain>.workers.dev`

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [TanStack Start](https://tanstack.com/start) (SSR) + TanStack Router, React 19 |
| Build | Vite 8 (rolldown) + [Nitro](https://nitro.build) (Node server or Cloudflare preset) |
| Styling | Tailwind CSS v4 + Radix UI primitives (shadcn-style, in `src/components/ui`) |
| Backend | [Supabase](https://supabase.com) (Postgres + Row Level Security) |
| Server logic | TanStack **server functions** (`createServerFn`), not Supabase Edge Functions |
| Payments | [Stripe](https://stripe.com), called **directly** (`api.stripe.com`) — embedded checkout |
| Email | [Resend](https://resend.com) (verification codes, invoice PDFs) |
| Hosting | Azure Container Apps (Cloudflare Worker deployment remains supported) |
| Package manager | [Bun](https://bun.sh) |

---

## Quick start

> **WSL users:** run the JS toolchain *inside* WSL, never from Windows against the
> `\\wsl.localhost` share — see [Development on WSL](#development-on-wsl).

```bash
# 1. Install dependencies
bun install

# 2. Configure environment
cp env .env          # the shipped `env` file is NOT auto-loaded by Vite; copy it
#  …then fill in the blanks (see Environment variables below)

# 3. Run the dev server  → http://localhost:8080  (falls back to 8081 if taken)
bun run dev
```

### Commands

```bash
bun run dev      # Vite dev server (SSR), port 8080
bun run build    # Nitro Cloudflare build → .output/
bun run build:container # Nitro Node server build → .output/
bun run lint     # eslint
bun run format   # prettier --write .
bunx wrangler deploy   # deploy the built Worker (see DEPLOYMENT.md)
```

---

## Environment variables

Local secrets live in `.env` (gitignored via `.env*`). `VITE_`-prefixed vars are
**public** and may be used as a build fallback; deployed containers normally serve
them from `/runtime-config.js`. Everything else is **server-only**.

| Variable | Side | Required for |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | client | browser Supabase client |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | server | DB writes / admin (bypasses RLS) |
| `SUPABASE_PUBLISHABLE_KEY` | server | auth middleware |
| `RESEND_API_KEY` | server | email verification + invoice emails |
| `VITE_PAYMENTS_CLIENT_TOKEN` (`pk_test_`/`pk_live_`) | client | enables the card-payment UI |
| `STRIPE_SANDBOX_API_KEY` / `STRIPE_LIVE_API_KEY` | server | creating checkout sessions (Stripe **secret**/restricted keys) |
| `PAYMENTS_SANDBOX_WEBHOOK_SECRET` / `PAYMENTS_LIVE_WEBHOOK_SECRET` | server | Stripe webhook signature verification |
| `COMPANY_*`, `INVOICE_*` | server | invoice PDF details |

Card checkout needs **both** the publishable key (client) **and** the secret/server
key. The publishable key alone only un-hides the card UI. The invoice/bank-transfer
flow needs no Stripe keys (only `RESEND_API_KEY`).

See [`.dev.vars.example`](.dev.vars.example) for the Cloudflare `wrangler dev` /
production secret layout.

---

## Project structure

```
src/
  routes/                    # file-based routes (TanStack Router); api/ holds server routes
    __root.tsx               # root shell, head tags, error boundary
    index.tsx, about.tsx …   # marketing pages
    api/public/payments/webhook.ts   # Stripe webhook handler
  components/
    forms/                   # signup / contact forms (client + serverFn calls)
    ui/                      # Radix/shadcn primitives
    site-header.tsx, …
  lib/
    forms.functions.ts       # serverFns: email verification, signup, contact
    payments.functions.ts    # serverFns: Stripe checkout + invoice PDF
    stripe.ts                # CLIENT Stripe helpers (publishable key)
    stripe.server.ts         # SERVER Stripe client (secret key, webhook verify)
    i18n.ts, utils.ts, error-*.ts
  integrations/supabase/
    client.ts                # anon/publishable client (browser)
    client.server.ts         # service-role client (server only — never expose)
    auth-middleware.ts       # validates bearer token (server)
    auth-attacher.ts         # attaches bearer token (client)
  server.ts                  # SSR entry + friendly error page wrapper
  start.ts                   # global middleware registration
supabase/migrations/         # SQL migrations (RLS enabled on every table)
vite.config.ts               # stock TanStack Start config (no Lovable)
wrangler.toml                # Cloudflare Workers deploy config
```

---

## Architecture notes

- **Server/client boundary is load-bearing.** `*.server.ts` files and code inside a
  `createServerFn().handler()` run server-only and are tree-shaken from the client
  bundle. `*.functions.ts` and route files ship to the client — never import a
  `.server.ts` module at their top level; import it lazily inside the handler:
  ```ts
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  ```
- **Two Supabase clients:** `client.ts` (anon/publishable, browser) and
  `client.server.ts` (service-role, bypasses RLS — **server only, never expose**).
- **Auth:** `attachSupabaseAuth` (client middleware) attaches the bearer token;
  `requireSupabaseAuth` (server middleware) validates it.
- **Row Level Security:** every table has RLS enabled. Public forms grant `INSERT`
  to `anon`; sensitive tables (`email_verifications`, `orders`) are service-role only.
- **Render-time safety:** never `throw` at render for an unconfigured optional
  feature — it takes down the whole SSR route via the error boundary. Guard and
  degrade instead (see `isPaymentsConfigured()` / `getStripe()` returning `null` in
  `src/lib/stripe.ts`).

---

## Payments (Stripe)

Stripe is called **directly** — no gateway. The embedded checkout uses a Stripe
**Price** looked up by the key `phishing_assessment_per_worker` (€5.00 EUR one-time,
charged × worker count). To enable payments you need:

1. A publishable key in `VITE_PAYMENTS_CLIENT_TOKEN` (`pk_test_…`/`pk_live_…`).
2. A secret/restricted key in `STRIPE_SANDBOX_API_KEY` / `STRIPE_LIVE_API_KEY`
   (scopes: Checkout Sessions write, Prices read, Payment Intents).
3. A Stripe Price with lookup key `phishing_assessment_per_worker`.
4. A webhook → `…/api/public/payments/webhook?env=<sandbox|live>` whose signing
   secret is `PAYMENTS_*_WEBHOOK_SECRET` (so paid orders auto-update).

The invoice / bank-transfer flow needs no Stripe keys.

---

## Database & migrations

Migrations live in [`supabase/migrations`](supabase/migrations). Tables:
`signup_requests`, `demo_requests`, `contact_messages` (public `INSERT`),
`email_verifications` and `orders` (service-role only). All have RLS enabled.

---

## Build & deploy

```bash
bun run build          # Nitro emits the Cloudflare Worker to .output/
bunx wrangler deploy   # ships it
```

Full runbook — including Worker **secrets** management and the gotchas — is in
**[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Development on WSL

This project lives on the **WSL (Ubuntu) ext4 filesystem**. Do **not** run the
Node/Bun toolchain from Windows against the `\\wsl.localhost` (9P) share — `bun
install` corrupts `node_modules` and Vite can't resolve packages over UNC paths.
Always run inside WSL:

```bash
wsl.exe -d Ubuntu-20.04 -e bash -lc 'cd ~/github/Strawberry && export PATH="$HOME/.bun/bin:$PATH" && bun run dev'
```

WSL2 forwards `localhost`, so `http://localhost:8080` opens directly in a Windows
browser. File-editing tools work fine over the `\\wsl.localhost` path — only the
**execution** of the JS toolchain must happen inside WSL. See `CLAUDE.md` for the
full set of agent/human directives.
