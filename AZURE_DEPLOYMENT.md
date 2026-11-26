# Azure Container Apps deployment

The repository builds one immutable Node/Nitro container image per commit. GitHub
Actions pushes it to Azure Container Registry, deploys it to staging, verifies
`/healthz`, and then promotes that exact image to the protected production
environment.

## GitHub configuration

Repository variables:

- `AZURE_CLIENT_ID`
- `AZURE_TENANT_ID`
- `AZURE_SUBSCRIPTION_ID`
- `AZURE_RESOURCE_GROUP`
- `AZURE_ACR_NAME`

Repository-level app-name variables:

- `AZURE_STAGING_CONTAINER_APP_NAME`
- `AZURE_PRODUCTION_CONTAINER_APP_NAME`

Create `staging` and `production` GitHub environments. The `production`
environment must have required reviewers. Azure authentication uses GitHub OIDC,
so no Azure client secret is stored in GitHub.

## Runtime configuration

The container listens on port `8080`; Azure probes `/healthz`. Public Supabase and
Stripe configuration comes from `/runtime-config.js`, allowing staging and
production to use separate projects while running the same image.

Configure these runtime values per Container App:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `STRIPE_PUBLIC_KEY`

Server-only values such as `SUPABASE_SERVICE_ROLE_KEY`, Stripe secret keys,
webhook secrets, Resend, and provisioning credentials must be supplied as Key
Vault-backed Container Apps secrets.

Shared Azure infrastructure and the web/API/GoPhish Container Apps definitions
live in the `gophish-kit` repository under `infra/azure`.
