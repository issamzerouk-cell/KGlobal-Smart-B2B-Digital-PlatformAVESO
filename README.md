# KAVESO — Global Business Ecosystem

KAVESO is a B2B discovery and connection platform for companies, factories, suppliers, buyers, distributors, investors and service providers.

## Current project status

This repository contains the responsive KAVESO web application, a demonstration company directory, Supabase-backed account and business workflows, and a Pi Network authentication integration under active testing.

**Important:** the Pi integration is currently configured with the Pi SDK sandbox option for Preview testing. It has not been certified as a production Pi login flow. The existing email/password UI and handlers are still present in this branch, so the application does **not yet meet a Pi-SDK-exclusive-authentication requirement**. Do not represent it as Pi-exclusive until those routes are deliberately retired and the complete Pi flow has been tested.

The public company directory includes demonstration listings. A listing is not a verified KAVESO member unless the application explicitly displays its verified membership status.

## Main features in this build

- Responsive landing page and company directory.
- Sector and specialization discovery, country filters and exact company-name matching.
- Company result cards, website links and saved shortlist.
- Supabase Auth session handling and Row Level Security (RLS) for profiles, companies, products and trade inquiries.
- Pi SDK sign-in integration with server-side Pi identity verification and Supabase session creation.
- Public Terms of Service and Privacy Policy pages.

Some platform concepts, including complete multilingual translation, production AI services, payments, and full blockchain workflows, remain planned or require separate implementation and verification.

## Supabase setup

1. Create or select the Supabase project.
2. Run the complete supabase/schema.sql file in the Supabase SQL Editor.
3. Run supabase/migrations/20261220_pi_identity_links.sql after the base schema. It creates or completes the private Pi identity mapping table and restricts direct access to trusted server code.
4. In Supabase project settings, obtain the Project URL and the publishable key (or legacy anon public key).
5. Configure the Vercel environment variables listed below, then redeploy the Preview branch.

The Pi identity migration must be applied before Pi sign-in can provision or look up a KAVESO account. The migration is designed to be re-runnable; if it reports existing duplicate or null identity rows, investigate those rows rather than deleting data blindly.

## Vercel environment variables

### Browser build variables

These values are public and are used by the browser Supabase client:

- VITE_SUPABASE_URL — Supabase project URL.
- VITE_SUPABASE_ANON_KEY — Supabase publishable/anon public key.

Never put a Supabase secret/service-role key in a variable prefixed with VITE_.

### Server-only Pi session variables

These values are used by api/auth/pi-session.js and must never be exposed to browser code:

- SUPABASE_URL — Supabase project URL.
- SUPABASE_ANON_KEY — Supabase publishable/anon public key, used by the server to create a user session.
- SUPABASE_SERVICE_ROLE_KEY — Supabase secret/service-role key. Server only.
- KAVESO_PI_AUTH_SECRET — a unique random secret of at least 32 characters. Keep it stable; changing it without a credential-rotation plan can prevent existing Pi-linked accounts from signing in.

Do not paste secrets into GitHub files, issues, or chat messages. Configure Preview and Production scopes separately. Test the Preview deployment before changing Production configuration.

## Pi authentication flow

1. The Pi SDK is initialized in the browser.
2. The user approves authentication in Pi Browser.
3. KAVESO sends the Pi access token to its same-origin /api/auth/pi-session endpoint.
4. The server validates the token with Pi's /v2/me endpoint.
5. The server maps the verified Pi UID to an internal Supabase Auth user and returns a Supabase session.
6. The browser stores that session through Supabase Auth so existing auth.uid() RLS policies continue to work.

The Pi UID-to-user mapping is private and is not readable by browser roles. The service-role key is used only on the server.

**Account migration limitation:** a first Pi login provisions a separate internal KAVESO account. Existing email/password accounts and their records are not automatically merged or transferred. A secure account-linking and migration workflow is still required before legacy users can move to Pi-only authentication.

## Local development

    npm install
    npm run dev

## Production build

    npm run build

Vercel is configured through vercel.json to build with npm run build and publish the dist directory.

## Database tables

- profiles — user profile and account type.
- companies — company pages, ownership and verification status.
- products — company products and service catalog entries.
- trade_inquiries — buyer/supplier inquiry messages.
- pi_identity_links — private server-managed mapping from verified Pi UID to Supabase Auth user.

RLS is enabled for application tables. Public discovery is limited to verified companies and their products; owners can manage their own company records; inquiries are private to senders and recipient company owners. Administrative verification changes must be performed through a trusted server/admin context.

## Release checklist

- Apply and verify the base schema and Pi identity migration.
- Confirm all required Preview environment variables are configured without exposing secret values.
- Run the GitHub production-build workflow and inspect its result.
- Test the Preview build in Pi Browser, including the Pi approval step and resulting Supabase session.
- Test company creation, ownership restrictions, product access, inquiry privacy and sign-out.
- Resolve Pi-only authentication and legacy account migration requirements before claiming exclusive Pi authentication.
- Do not change sandbox: true to production mode until the Pi app configuration and production credentials are confirmed.
