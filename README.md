# KAVESO — Global B2B Digital Platform

KAVESO is an early-stage global B2B discovery and business-connection platform. The current repository contains a responsive web application, Supabase client integration, company/product and trade-inquiry workflows, promotion-request management, and an owner administration layer.

## Current application capabilities

- Responsive landing page and business discovery directory with sector and country filtering.
- Single KAVESO account flow for individuals, companies, suppliers, buyers, distributors and service providers.
- Supabase email/password authentication, email confirmation, password recovery and sign-out.
- Company profiles with owner management and an owner-controlled verification workflow.
- Product and service listings linked to company profiles.
- Trade inquiries, including sender and recipient views and status handling.
- Promotion/service requests, customer tracking and an owner-side request dashboard.
- In-app notifications and an owner activity audit log.
- Locale-aware currency and date formatting.
- Language selector for 11 languages: English, Arabic, French, Spanish, German, Portuguese, Simplified Chinese, Turkish, Italian, Russian and Japanese. Translation coverage is expanded across the main interface and common workflows, but is not yet exhaustive. User-generated company and product descriptions remain in the language supplied by their authors.

## Features that are not yet live

The current AI matching experience is a transparent keyword/sector discovery prototype. A dedicated AI model, live market intelligence, blockchain credentials, smart contracts, decentralized settlement and Pi payments are future integrations and must not be represented as operational payment or blockchain features until they are implemented and tested.

The current business directory also includes demonstration/public directory entries. Those entries are not verified KAVESO members.

The travel/social database foundation is being added incrementally. Until supplier inventory and server-verified Pi payment completion are connected, KAVESO must label hotel actions as booking requests or inquiries—not confirmed reservations—and must never show a request as paid before Pi server-side completion.

## Supabase configuration

The browser client reads only these public environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never expose a Supabase `service_role` key in frontend code or any `VITE_*` variable.

Pi sign-in also requires these server-only Vercel Production environment variables: `SUPABASE_URL` (or `VITE_SUPABASE_URL`), `SUPABASE_ANON_KEY` (or `VITE_SUPABASE_ANON_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, and `KAVESO_PI_AUTH_SECRET` (at least 32 characters). Pi travel checkout additionally requires the Pi Developer Portal Server API Key as `PI_API_KEY`. `PI_API_KEY`, the service-role key and the Pi auth secret must never use a `VITE_` prefix or be exposed to browser code.

The base schema is in `supabase/schema.sql`. For a new Supabase project, review and apply the SQL files in this dependency order, one at a time, verifying each succeeds before proceeding:

1. `supabase/schema.sql` — profiles, companies, products and trade inquiries.
2. `supabase/company-management-migration.sql` — repeatable company visibility and inquiry-owner policies (the base schema already includes the equivalent protections).
3. `supabase/monetization-plans-migration.sql` — subscription plans and requests.
4. `supabase/dual-currency-payments-migration.sql` — pricing fields, exchange settings and the singleton KAVESO owner registry (including its email field).
5. `supabase/revenue-channels-migration.sql` — promotion requests; requires steps 3 and 4.
6. `supabase/migrations/20261219_company_review_admin.sql` — owner-only verification; requires the owner registry from step 4.
7. `supabase/migrations/20261219_kaveso_notifications.sql` — notification triggers; requires promotion requests and the owner registry.
8. `supabase/migrations/20261219_owner_audit_log.sql` — owner audit trail; requires the owner-check function from step 6.
9. `supabase/migrations/20261220_pi_identity_links.sql` — private Pi UID-to-Supabase-user mapping; required for Pi sign-in and grants access only to `service_role`.
10. `supabase/migrations/20261222_public_directory.sql` — public read-only company directory schema and starter listings. This migration includes the public-directory seed; do not also run `supabase/public-directory-seed.sql` unless you have checked the existing schema first.
11. `supabase/migrations/20261226_travel_social_pi_foundation.sql` — traveler profiles, follow relationships, trip plans, social posts/comments/likes, saved destinations, hotel booking requests, and private Pi payment audit records. Booking requests are inquiries only; they are not confirmed hotel reservations. Apply only after reviewing existing objects and RLS policies.

For an existing project, do not replay this sequence blindly. Compare its actual tables, columns, constraints, triggers and RLS policies first; apply only missing compatible changes. The owner registry must contain the authenticated application owner's user ID before owner-only dashboard actions can work. After the intended owner has registered, use `supabase/operations/link_kaveso_owner.sql`: replace its placeholder email, run it once in the Supabase SQL Editor as project administrator, and verify the returned owner row. The script intentionally fails if the account is not registered or the singleton registry row is missing. Do not assign owner access to an unverified account.

For a read-only inventory of the tables, columns and RLS flags used by the app, run `supabase/operations/check_release_readiness.sql`. Before production release, follow `supabase/operations/production_release_checklist.md` for the required database, owner, authentication, Vercel and browser acceptance steps. For a new Supabase project, review the base schema and all required migrations before applying them. For an existing project, do not rerun schema changes blindly; compare the current database structure first.

## Build and automated checks

- `npm run build` builds the production site into `dist`.
- `npm run check:localization` checks language catalog presence, dynamic translation hooks, currency/date formatting, HTML ID uniqueness, internal navigation targets and password-recovery regression rules.
- GitHub Actions runs the production build and localization/structure checks for pushes and pull requests.

## Vercel

Vercel is configured through `vercel.json` to use Vite, run `npm run build`, and publish `dist`. Set the two public Supabase environment variables in the Vercel project and configure Supabase Authentication Site URL and Redirect URLs to match the final deployed domain. Add the Pi domain only after the production domain and redirect configuration are confirmed.

## Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run check:localization
```

## Release status

A successful GitHub Actions build verifies compilation, not a live production deployment or a full browser/database end-to-end test. Final release still requires a current Vercel deployment, verification of Supabase environment variables and owner linkage, and real sign-up/sign-in, company, product, inquiry, promotion and notification tests.
