# KAVESO production release checklist

Use this checklist only after the code branch has passed GitHub Actions. A successful build is not proof that Supabase, authentication, or the live website works end to end.

## 1. Confirm the database before changing it

1. Open the intended Supabase project.
2. Run `check_release_readiness.sql` in the SQL Editor as a project administrator.
3. Compare the returned tables, columns, and RLS flags with the application queries and existing migrations.
4. For a new project, apply the SQL files in the dependency order documented in the repository README: base schema, company management, monetization plans, dual-currency/owner registry, revenue channels, company review, notifications, owner audit log, then Pi identity links and the public directory migration. Run each file separately and confirm success before continuing.
5. For an existing project, do not replay migrations blindly. Check current objects and apply only missing compatible changes. The owner-link operation expects the owner registry to contain both `owner_user_id` and `email`.
6. Apply `supabase/migrations/20261220_pi_identity_links.sql` after confirming the `auth.users` table is available. It creates the private Pi UID mapping and grants table access only to `service_role`.
7. Apply `supabase/migrations/20261222_public_directory.sql` to create and seed the read-only public directory. Do not run the older `supabase/public-directory-seed.sql` as a second setup path without comparing the current schema.
8. Verify RLS and policies for company ownership, company review, trade inquiries, promotion requests, notifications, subscriptions, and owner audit records.

## 2. Configure authentication and the application owner

1. Register the intended owner account through the application after the production URL is available.
2. Confirm the email address using the latest confirmation email.
3. In Supabase Authentication URL Configuration, set the production Site URL and exact allowed Redirect URLs for the deployed domain. Add the Pi domain only after it is connected and verified.
4. Replace the placeholder in `link_kaveso_owner.sql` with the exact email used for the registered owner account, then run it once as project administrator.
5. Verify that the owner registry returns the intended authenticated user ID and email.
6. Confirm a normal user cannot access owner-only review, pricing, promotion administration, or audit-log data.

## 3. Configure and deploy the website

1. Confirm the GitHub pull request is reviewed and intentionally merged into `main`.
2. In the Vercel project, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the correct production environment.
3. For Pi authentication, configure server-only `SUPABASE_URL` (or reuse `VITE_SUPABASE_URL`), `SUPABASE_ANON_KEY` (or reuse `VITE_SUPABASE_ANON_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, and `KAVESO_PI_AUTH_SECRET` (minimum 32 characters). Never prefix service-role or Pi auth secrets with `VITE_`.
4. Never add a Supabase `service_role` key to frontend environment variables.
5. Confirm the Vercel build command is `npm run build` and output directory is `dist`.
6. Deploy only when the Vercel account's deployment quota permits it.
7. Verify the deployment URL directly before changing domain settings.

## 4. Run real browser and database acceptance tests

- Create an account, confirm email, sign in, sign out, and recover the password.
- Create, edit, and delete a company profile; confirm new profiles remain pending until owner review.
- Create, edit, and delete a product owned by that company.
- Send a trade inquiry and test both sender and recipient status views.
- Submit a promotion request and test owner quote/status updates.
- Confirm notifications are generated, visible only to their recipient, and can be marked read.
- Confirm owner activity is recorded and cannot be read by ordinary users.
- Repeat key actions with network interruption and confirm the interface does not report unconfirmed operations as successful.
- Test Arabic RTL and each available language across landing, authentication, directory, dashboards, forms, notifications and errors.
- Test desktop and mobile layouts and verify browser console/network errors.

## 5. Connect the Pi domain and describe live features accurately

Connect the Pi domain only after the Vercel deployment is stable and its domain/redirect configuration is verified. Pi payments, blockchain credentials, smart contracts and dedicated AI integrations must remain labelled as future integrations until separately implemented, legally reviewed and tested.
