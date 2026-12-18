# KAVESO revenue channels — activation guide

The commercial revenue interface is committed to the `main` branch. It is not live until the database migrations below are applied and Vercel deploys a successful build.

## 1. Apply database migrations in this exact order

Open the Supabase project SQL Editor and run each complete file from this repository, one at a time:

1. `supabase/monetization-plans-migration.sql`
2. `supabase/dual-currency-payments-migration.sql`
3. `supabase/revenue-channels-migration.sql`

Do not run step 2 before step 1, or step 3 before steps 1 and 2. Review the SQL and confirm each run succeeds before continuing.

## 2. Designate the KAVESO app owner

1. Create and confirm the account that will own the application using KAVESO's normal sign-up flow.
2. In Supabase SQL Editor, run the following after replacing the placeholder with the exact sign-in email of that account:

```sql
update public.kaveso_app_owner
set owner_user_id = (
  select id from auth.users
  where lower(email) = lower('YOUR_OWNER_LOGIN_EMAIL')
),
updated_at = now()
where singleton = true
and (
  select count(*) from auth.users
  where lower(email) = lower('YOUR_OWNER_LOGIN_EMAIL')
) = 1;

select
  o.owner_user_id,
  u.email
from public.kaveso_app_owner o
left join auth.users u on u.id = o.owner_user_id
where o.singleton = true;
```

Check that the final query shows the intended account. The application owner is a privileged role; do not assign it to a public/test account. Do not share passwords, service-role keys, or database secrets.

## 3. Deploy the GitHub changes

The current Vercel status reports `build-rate-limit`. This is a Vercel account/build quota restriction, not proof of a source-code error. Wait for the quota reset or use an eligible Vercel plan, then retry deployment from the Vercel project.

## 4. Verify the feature

Sign in as the designated owner:
- Confirm the Owner pricing control and Commercial revenue dashboard are visible.
- Submit a test promotion request from a separate test account.
- Confirm the request appears in the owner's dashboard.
- Set a test quote and request status.
- Only after an actual payment is received should the owner set Payment to `paid`.
- Confirm the revenue summary changes, then mark any test data appropriately (for example refunded) or remove it using a reviewed administrative process.

A promotion request is not a payment. The dashboard is a manual owner-maintained receipt ledger; it is not a payment gateway, invoicing system, tax system, escrow, or automatic transaction-commission processor. No Pi payment or exchange-rate conversion is activated by these migrations.

## Pricing shown to customers

The displayed launch prices are indicative examples only: standard ad $10, premium ad $25, featured listing $15, product promotion $10, and professional profile/translation from $20. Confirm the quote, currency, taxes, terms, and service availability before accepting payment.

Qualified lead services must be consent-based. Do not sell private personal data or share contact details without a lawful basis and clear user consent.
