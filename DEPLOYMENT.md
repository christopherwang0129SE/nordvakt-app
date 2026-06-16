# Deployment

Nordvakt deploys as a single **Cloudflare Worker** that serves the static client
assets *and* runs the server code (Supabase auth, Stripe, Resend, form handlers).
The build is produced by **Nitro's Cloudflare preset**; `wrangler` ships it.

---

## TL;DR

```bash
bun run build          # Nitro → .output/server/index.mjs + .output/public/
bunx wrangler deploy   # uploads the Worker (reads .wrangler/deploy/config.json)
```

Secrets are set **once** (see below) and persist across subsequent deploys.

---

## Prerequisites

- A Cloudflare account and a `workers.dev` subdomain enabled.
- `wrangler` auth: either `wrangler login`, or a `CLOUDFLARE_API_TOKEN` env var
  (use the **"Edit Cloudflare Workers"** API-token template; scope it and set a TTL).
- The repo built at least once (`bun run build`).

---

## 1. Build

```bash
bun run build
```

Nitro emits:

```
.output/server/index.mjs     # Worker entry  (referenced by wrangler)
.output/server/wrangler.json # Nitro-generated wrangler config (overrides root wrangler.toml main/assets)
.output/public/              # static client assets (ASSETS binding)
.wrangler/deploy/config.json # redirect so `wrangler deploy` picks up the generated config
```

> **Note:** `wrangler.toml` at the repo root is informational for `name`,
> `compatibility_flags`, `routes`, and `[vars]`. Nitro **overrides** its `main`
> and `assets` — `wrangler deploy` uses `.output/server/wrangler.json` via the
> redirect in `.wrangler/deploy/config.json`. You'll see a warning to this effect
> during deploy; it's expected.

`VITE_*` vars are inlined into the client bundle **at build time** — make sure they
are in `.env` *before* you run `bun run build`. They are **not** Worker secrets.

---

## 2. Deploy

```bash
# with a token:
CLOUDFLARE_API_TOKEN=… bunx wrangler deploy
# or, after `wrangler login`:
bunx wrangler deploy
```

Validate first with `bunx wrangler deploy --dry-run`.

If the `workers.dev` URL 404s after a first deploy, the subdomain route may be
disabled for the Worker. Enable it in the dashboard (Worker → Settings → Domains &
Routes → enable `workers.dev`), or add `"workers_dev": true` to the deploy config.

---

## 3. Secrets (server-side env)

These are **server-only** and must be set as **encrypted Worker secrets** — not as
plaintext `[vars]`. Set each once:

```bash
bunx wrangler secret put SUPABASE_URL --name nordvakt
bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name nordvakt
bunx wrangler secret put SUPABASE_PUBLISHABLE_KEY --name nordvakt
bunx wrangler secret put RESEND_API_KEY --name nordvakt
bunx wrangler secret put STRIPE_LIVE_API_KEY --name nordvakt
bunx wrangler secret put PAYMENTS_LIVE_WEBHOOK_SECRET --name nordvakt
# optional invoice footer:
bunx wrangler secret put COMPANY_NAME --name nordvakt
bunx wrangler secret put INVOICE_IBAN --name nordvakt
bunx wrangler secret put INVOICE_BIC --name nordvakt
```

Secrets **persist across deploys** (wrangler inherits them), so a later
`bun run build && wrangler deploy` will not wipe them.

`NODE_ENV=production` is a plain `[vars]` entry in the config — non-sensitive, fine
as plaintext.

### Secrets best practices

- **Encrypted secrets, not plaintext `[vars]`**, for anything sensitive
  (`SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_*`, `RESEND_API_KEY`, webhook secrets).
  `[vars]` are visible in the dashboard and are replaced from config on every deploy.
- **Never commit secrets.** `.env*` and `.dev.vars` are gitignored — keep it that way.
  Don't hand-edit secret values into `wrangler.toml` (it's tracked).
- **Public vs secret:** `VITE_*` / publishable / anon keys are *meant* to ship in the
  browser bundle. Service-role keys, Stripe secret/restricted keys, and webhook
  secrets are server-only and must never be `VITE_`-prefixed.
- **Least privilege + rotation:** use Stripe **restricted** keys (`rk_…`) scoped to
  the needed resources; use scoped, short-TTL Cloudflare tokens; rotate anything ever
  pasted into a chat, terminal history, or CI log.
- The **Supabase service-role key bypasses RLS** (full DB access) — treat it as the
  crown jewel.

### Gotchas we actually hit (read this before scripting secrets)

1. **`10013` right after first deploy is transient.** Cloudflare's secrets endpoint
   isn't ready for ~2 minutes after a Worker is first created. Wait, then retry.
2. **`10053` "binding name already in use".** You cannot set a *secret* with the same
   name as an existing plaintext *var*. If a value was first deployed as a `[vars]`
   entry, remove it from the config and redeploy (which deletes the var) **before**
   setting the secret.
3. **Strip quotes when scripting.** The shipped `env` file uses `KEY="value"` syntax.
   `bun` and Vite's `loadEnv` strip the surrounding quotes automatically, but a naive
   hand-rolled parser does not — storing `"https://…"` (quotes included) yields
   `Invalid supabaseUrl`. Always strip surrounding quotes (and trailing CR) when
   piping `.env` values into `wrangler secret put`.

---

## 4. Local production-like run (`wrangler dev`)

```bash
cp .dev.vars.example .dev.vars   # fill in server secrets; .dev.vars is gitignored
bunx wrangler dev
```

---

## 5. Stripe live setup

1. Set `VITE_PAYMENTS_CLIENT_TOKEN=pk_live_…` (rebuild so it's inlined) and the
   secret `STRIPE_LIVE_API_KEY` (`sk_live_…` or a scoped `rk_live_…`).
2. Ensure a Stripe **Price** exists with lookup key `phishing_assessment_per_worker`
   (€5.00 EUR, one-time). Create it in the Dashboard or via the API.
3. Create a webhook endpoint →
   `https://nordvakt.<subdomain>.workers.dev/api/public/payments/webhook?env=live`
   and store its signing secret as `PAYMENTS_LIVE_WEBHOOK_SECRET`.

---

## 6. Verify

```bash
curl -i https://nordvakt.<subdomain>.workers.dev/         # expect HTTP 200
```

A `200` that renders the marketing page confirms SSR + assets. If you see
`Invalid supabaseUrl` or "Missing Supabase", the server secrets are wrong/missing
(see gotcha #3). Then exercise a real form submission to confirm the Supabase path
end-to-end.
