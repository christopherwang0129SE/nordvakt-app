# Strawberry agent guide

This repository is Nordvakt's public marketing, signup, checkout, and payment
webhook application. After a confirmed payment, server-side code calls the
control plane to provision the customer's organization.

## System context

- Downstream service: `shuhia/nordvakt-cybersecurity` via
  `POST /api/public/provision`.
- Indirect downstream: `David-Dashboard/gophish-kit`; Strawberry must never call
  it or GoPhish directly.
- The provisioning call belongs in server-only code. Never expose
  `PROVISIONING_API_KEY`, Supabase service-role credentials, Resend credentials,
  or Stripe secret keys to browser bundles.

The provider-owned contract is
`shuhia/nordvakt-cybersecurity/contracts/provisioning-api.v1.yaml`. Generated
consumer types live in `src/generated/provisioning-api.v1.d.ts`. When the
provider contract changes, regenerate these types and update the provisioning
client in the same coordinated change.

## Validation

```bash
bun install --frozen-lockfile
bun run test
bun run build:container
```

For cross-repository work, also read the platform `AGENTS.md` and run its
`scripts/check-contracts.sh`.

