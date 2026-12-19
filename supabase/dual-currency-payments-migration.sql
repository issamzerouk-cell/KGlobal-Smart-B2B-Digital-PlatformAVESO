-- KAVESO dual-currency payments and owner-controlled pricing.
-- Apply AFTER monetization-plans-migration.sql in Supabase SQL Editor.
-- This migration prepares the schema only; it does not collect or verify payments.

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

alter table public.subscription_plans
  drop constraint if exists subscription_plans_billing_interval_check;
alter table public.subscription_plans
  add constraint subscription_plans_billing_interval_check
  check (billing_interval in ('monthly','yearly','two_years','three_years','custom','free'));

comment on column public.subscription_plans.price_usd is
  'USD list price for the plan term. Only the designated KAVESO app owner can change it through the authenticated app.';

-- Initial Kompass-style listing prices. The app owner can change prices from the dashboard.
update public.subscription_plans set price_usd = 0, billing_interval = 'free'
where plan_code = 'free';
update public.subscription_plans set price_usd = 40, billing_interval = 'yearly'
where plan_code = 'business';
update public.subscription_plans set price_usd = 70, billing_interval = 'two_years'
where plan_code = 'professional';
update public.subscription_plans set price_usd = 90, billing_interval = 'three_years'
where plan_code = 'enterprise';

-- Approved USD-per-Pi conversion rate. usd_per_pi = USD value of one Pi.
create table if not exists public.payment_exchange_settings (
  singleton boolean primary key default true check (singleton = true),
  usd_per_pi numeric(20,10),
  rate_source text,
  rate_reference text,
  effective_at timestamptz,
  updated_at timestamptz not null default now(),
  is_active boolean not null default false,
  check (usd_per_pi is null or usd_per_pi > 0),
  check (
    is_active = false or
    (is_active = true and usd_per_pi is not null
      and rate_source is not null and length(trim(rate_source)) > 0
      and effective_at is not null)
  )
);
insert into public.payment_exchange_settings(singleton,is_active)
values (true,false)
on conflict (singleton) do nothing;
alter table public.payment_exchange_settings enable row level security;

drop policy if exists "Public can view active KAVESO exchange rate" on public.payment_exchange_settings;
create policy "Public can view active KAVESO exchange rate"
  on public.payment_exchange_settings for select
  using (is_active = true);
grant select on public.payment_exchange_settings to anon, authenticated;
revoke insert, update, delete on public.payment_exchange_settings from anon, authenticated;

-- Requests can express a preferred route; neither route means payment completed.
alter table public.subscription_requests
  drop constraint if exists subscription_requests_requested_payment_method_check;
alter table public.subscription_requests
  add constraint subscription_requests_requested_payment_method_check
  check (requested_payment_method in ('usd_pending','pi_network_pending','other_pending'));
comment on column public.subscription_requests.requested_payment_method is
  'Selected payment route only. usd_pending/pi_network_pending do not prove payment or activate a subscription.';

-- Single designated app owner. Initially unassigned until configured by the project owner.
create table if not exists public.kaveso_app_owner (
  singleton boolean primary key default true check (singleton = true),
  owner_user_id uuid references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now()
);

-- Keep the owner email alongside the linked Auth user for the release-link script
-- and administrative verification. Safe for projects where the column already exists.
alter table public.kaveso_app_owner
  add column if not exists email text;

insert into public.kaveso_app_owner(singleton,owner_user_id)
values (true,null)
on conflict (singleton) do nothing;
alter table public.kaveso_app_owner enable row level security;
alter table public.kaveso_app_owner force row level security;

drop policy if exists "Only KAVESO owner can read owner setting" on public.kaveso_app_owner;
create policy "Only KAVESO owner can read owner setting"
  on public.kaveso_app_owner for select to authenticated
  using (owner_user_id = auth.uid());
grant select on public.kaveso_app_owner to authenticated;
revoke insert, update, delete on public.kaveso_app_owner from anon, authenticated;

drop policy if exists "KAVESO owner can view exchange setting" on public.payment_exchange_settings;
create policy "KAVESO owner can view exchange setting"
  on public.payment_exchange_settings for select to authenticated
  using (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ));

-- Only the configured app owner can update plan prices/availability.
drop policy if exists "KAVESO owner updates subscription plans" on public.subscription_plans;
create policy "KAVESO owner updates subscription plans"
  on public.subscription_plans for update to authenticated
  using (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ));
grant update (price_usd,billing_interval,is_active,updated_at)
  on public.subscription_plans to authenticated;

-- Only the configured app owner can update the Pi exchange-rate setting.
drop policy if exists "KAVESO owner updates Pi exchange setting" on public.payment_exchange_settings;
create policy "KAVESO owner updates Pi exchange setting"
  on public.payment_exchange_settings for update to authenticated
  using (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ));
grant update (usd_per_pi,rate_source,rate_reference,effective_at,updated_at,is_active)
  on public.payment_exchange_settings to authenticated;

-- ONE-TIME OWNER SETUP:
-- 1) Create/sign in to the KAVESO account that should own the application.
-- 2) In Supabase SQL Editor, replace the email below with that exact login email.
-- 3) Run as the Supabase project owner. The email must match exactly one Auth user.
-- update public.kaveso_app_owner
-- set owner_user_id = (select id from auth.users where lower(email)=lower('YOUR_OWNER_LOGIN_EMAIL')),
--     updated_at = now()
-- where singleton = true
--   and (select count(*) from auth.users where lower(email)=lower('YOUR_OWNER_LOGIN_EMAIL')) = 1;

comment on table public.kaveso_app_owner is
  'The one designated KAVESO application owner. Configure owner_user_id once from Supabase SQL Editor.';
-- Pi conversion remains inactive and unset until an approved rate source is selected.
-- No payment is collected, verified, or activated by this migration.
