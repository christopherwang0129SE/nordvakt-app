# Nordvakt Cybersecurity — Build Plan

Style locked: **Nordic Glass Minimalism** (off-white #fafafa, deep teal #134e4a accent, Instrument Sans display + Inter body, generous whitespace, large section numerals, soft ring/shadow cards).

## 1. Foundation
- Enable **Lovable Cloud** (database + server functions for the 3 forms).
- Port tokens verbatim into `src/styles.css` (`@theme`): `--color-brand-base`, `--color-brand-edge`, `--color-brand-accent`, font families.
- Load Inter + Instrument Sans via `<link>` in `__root.tsx`.
- Shared `Header` (Nordvakt wordmark, EN/SE/FI chips — visual only, "Log in" disabled, "Get Started" → /#signup) and `Footer` components.

## 2. Routes
```
/          Home (all sections from the prototype)
/about     Origin story + banking/pharma background
/faq       Full FAQ (8 questions)
/privacy   GDPR Privacy Policy (template, flagged for legal review)
/terms     Terms + DPA notes (template, flagged for legal review)
/contact   Questions form
```
Each route has its own `head()` with unique title + OG/description.

## 3. Home page composition (matches v2 prototype exactly)
1. Hero — headline, sub, **Start free training** + **Request live demo** CTAs
2. Product visual — 7/5 grid: AI-generated dashboard image (left), simulated phishing email card + teal explainer card (right)
3. Compliance strip — NIS2 / GDPR / EU Cybersecurity Act
4. How it works — 3 oversized numerals (01 Map your risk, 02 Deploy simulations, 03 Measure resilience)
5. Risks & stats — teal panel, 91% / €45k tiles
6. FAQ + Signup form, 2-col split
7. Footer with legal links

## 4. Forms (Lovable Cloud)
| Form | Location | Fields |
|---|---|---|
| **Signup / Assessment** | Home (right column) + dedicated section | work email, target recipient email, company size, sector, training context |
| **Demo request** | `/` modal-less inline section + hero CTA anchor | name, work email, company, company size |
| **Contact / Questions** | `/contact` | name, email, company (optional), message |

- Tables: `signup_requests`, `demo_requests`, `contact_messages` — each with `id`, `created_at`, `status` enum, fields, GRANTs.
- RLS: anon `INSERT` only; `SELECT` restricted (admin role added later).
- `createServerFn` per form with Zod validation server-side; react-hook-form + zod client-side.
- Success/error via shadcn `toast`.

## 5. AI-generated imagery
- Dashboard mock (1200×800) — clean light UI, threat metrics, charts. Replaces hero placeholder.
- Phishing email mock (kept as styled card, no image needed — matches prototype).

## 6. Legal pages
GDPR-aligned templates covering: controller, lawful basis, retention, subprocessors, DPA, user rights, contact. Top banner: "Template — pending legal review."

## 7. FAQ content (drafts for you to vet)
1. How does this impact employee privacy?
2. Can we customize simulation content?
3. Is the platform available in local languages?
4. Where is data stored?
5. How does this help with NIS2?
6. What does setup look like?
7. Pricing model?
8. Do you offer a DPA?

## Technical notes
- TanStack Start file-based routes; no `src/pages/`.
- Forms: `react-hook-form` + `zod` + `createServerFn` with `.inputValidator()`.
- Motion: subtle fade-up on scroll only (matches prototype's restraint).
- No additional CTAs, columns, or sections beyond what the prototype shows.

## Open defaults (will proceed unless you object)
- Site copy: English only in v1 (lang chips visual).
- No auth / admin dashboard in v1.
- "Log in" button hidden (no auth yet).

Approve and I'll build.