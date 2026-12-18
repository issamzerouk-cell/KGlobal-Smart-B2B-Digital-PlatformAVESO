-- KAVESO dual-currency payment preparation (USD / Pi).
-- Apply in Supabase SQL Editor after monetization-plans-migration.sql.
-- This migration does NOT process payments or activate subscriptions.

-- USD is the authoritative base price. The Pi equivalent must be calculated
-- from the approved ecosystem rate by a trusted server at checkout time.
alter table public.subscription_plans
  add column if not exists price_usd numeric(14,4);

do $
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
end $;

comment on column public.subscription_plans.price_usd is
  'Base subscription price in USD. Set only through a trusted admin/server workflow.';

-- One active approved conversion rate at a time. usd_per_pi means:
-- how many US dollars one Pi is worth for KAVESO checkout conversion.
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
    (is_active = false)
    or (is_active = true and usd_per_pi is not null and rate_source is not null
        and length(trim(rate_source)) > 0 and effective_at is not null)
  )
);

insert into public.payment_exchange_settings (singleton, is_active)
values (true, false)
on conflict (singleton) do nothing;

alter table public.payment_exchange_settings enable row level security;

drop policy if exists "Public can view active KAVESO exchange rate" on public.payment_exchange_settings;
create policy "Public can view active KAVESO exchange rate"
  on public.payment_exchange_settings for select
  using (is_active = true);

grant select on public.payment_exchange_settings to anon, authenticated;
revoke insert, update, delete on public.payment_exchange_settings from anon, authenticated;

-- Users may request either payment route, but requests remain pending.
alter table public.subscription_requests
  drop constraint if exists subscription_requests_requested_payment_method_check;

alter table public.subscription_requests
  add constraint subscription_requests_requested_payment_method_check
  check (requested_payment_method in ('usd_pending','pi_network_pending','other_pending'));

comment on column public.subscription_requests.requested_payment_method is
  'User-selected payment route only. usd_pending/pi_network_pending do not prove payment or activate a subscription.';

-- Security notes:
-- * Never trust a Pi amount or USD/Pi conversion supplied by the browser.
-- * A trusted server must read the active rate, calculate the quote, and record
--   an immutable quote snapshot before initiating a real payment.
-- * Verify payment with the official approved Pi payment flow/server callback
--   before granting paid entitlements.
-- * Do not expose Supabase service_role keys in frontend code.
-- * No payment is collected or confirmed by this migration.
