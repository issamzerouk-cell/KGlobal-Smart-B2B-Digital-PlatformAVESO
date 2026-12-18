-- KAVESO owner-controlled pricing and USD/Pi settings.
-- Apply AFTER monetization-plans-migration.sql and dual-currency-payments-migration.sql.
-- Do not expose service_role keys in the browser.

alter table public.subscription_plans
  add column if not exists price_usd numeric(14,4);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'subscription_plans_price_usd_nonnegative'
      and conrelid = 'public.subscription_plans'::regclass
  ) then
    alter table public.subscription_plans
      add constraint subscription_plans_price_usd_nonnegative
      check (price_usd is null or price_usd >= 0);
  end if;
end $$;

-- Initial annual launch prices. The app owner can change these in the dashboard.
update public.subscription_plans set price_usd = 0, price_currency = 'USD', billing_interval = 'free'
where plan_code = 'free';
update public.subscription_plans set price_usd = 49, price_currency = 'USD', billing_interval = 'yearly'
where plan_code = 'business';
update public.subscription_plans set price_usd = 199, price_currency = 'USD', billing_interval = 'yearly'
where plan_code = 'professional';
update public.subscription_plans set price_usd = 499, price_currency = 'USD', billing_interval = 'yearly'
where plan_code = 'enterprise';

create table if not exists public.kaveso_app_owner (
  singleton boolean primary key default true check (singleton = true),
  owner_user_id uuid references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now()
);

insert into public.kaveso_app_owner(singleton, owner_user_id)
values (true, null)
on conflict (singleton) do nothing;

alter table public.kaveso_app_owner enable row level security;
alter table public.kaveso_app_owner force row level security;

drop policy if exists "Only KAVESO owner can read owner setting" on public.kaveso_app_owner;
create policy "Only KAVESO owner can read owner setting"
  on public.kaveso_app_owner for select to authenticated
  using (owner_user_id = auth.uid());

grant select on public.kaveso_app_owner to authenticated;
revoke insert, update, delete on public.kaveso_app_owner from anon, authenticated;

-- Only the configured owner may change any plan price or plan availability.
drop policy if exists "KAVESO owner updates subscription plans" on public.subscription_plans;
create policy "KAVESO owner updates subscription plans"
  on public.subscription_plans for update to authenticated
  using (
    exists (select 1 from public.kaveso_app_owner o
            where o.singleton = true and o.owner_user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.kaveso_app_owner o
            where o.singleton = true and o.owner_user_id = auth.uid())
  );
grant update (price_usd, price_amount, price_currency, billing_interval, is_active, updated_at)
  on public.subscription_plans to authenticated;

-- The owner alone can set the Pi conversion rate and its source.
drop policy if exists "KAVESO owner updates Pi exchange setting" on public.payment_exchange_settings;
create policy "KAVESO owner updates Pi exchange setting"
  on public.payment_exchange_settings for update to authenticated
  using (
    exists (select 1 from public.kaveso_app_owner o
            where o.singleton = true and o.owner_user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.kaveso_app_owner o
            where o.singleton = true and o.owner_user_id = auth.uid())
  );
grant update (usd_per_pi, rate_source, rate_reference, effective_at, updated_at, is_active)
  on public.payment_exchange_settings to authenticated;

-- ONE-TIME OWNER SETUP:
-- 1) Create/sign in to the KAVESO account that should own the application.
-- 2) In Supabase SQL Editor, replace the email below with that exact login email.
-- 3) Run this statement as the Supabase project owner. It assigns app-owner control.
-- update public.kaveso_app_owner
-- set owner_user_id = (select id from auth.users where lower(email) = lower('YOUR_OWNER_LOGIN_EMAIL')),
--     updated_at = now()
-- where singleton = true
--   and (select count(*) from auth.users where lower(email) = lower('YOUR_OWNER_LOGIN_EMAIL')) = 1;

comment on table public.kaveso_app_owner is
  'Single designated KAVESO app owner. Set owner_user_id once from Supabase SQL Editor by the project owner.';
comment on column public.subscription_plans.price_usd is
  'Annual USD list price; only the designated KAVESO app owner may change it through the authenticated app.';
-- Pi price is deliberately not seeded. Pi amount is derived only after the owner configures an approved USD-per-Pi rate.
-- This migration does not collect or verify payments and does not activate paid subscriptions.
