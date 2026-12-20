-- KAVESO revenue channels: promotion requests and owner-managed revenue ledger.
-- Apply AFTER monetization-plans-migration.sql and dual-currency-payments-migration.sql.
-- This records requests and owner-confirmed receipts; it does NOT process payments.

create table if not exists public.promotion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service_code text not null check (service_code in (
    'advertising','featured_listing','qualified_leads',
    'product_promotion','transaction_commission','profile_services'
  )),
  company_name text not null check (length(trim(company_name)) between 2 and 160),
  details text not null check (length(trim(details)) between 5 and 4000),
  quoted_amount_usd numeric(14,2),
  request_status text not null default 'pending'
    check (request_status in ('pending','approved','rejected','completed')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','paid','refunded')),
  owner_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (quoted_amount_usd is null or quoted_amount_usd >= 0)
);

create index if not exists promotion_requests_user_created_idx
  on public.promotion_requests(user_id, created_at desc);
create index if not exists promotion_requests_status_created_idx
  on public.promotion_requests(request_status, created_at desc);

alter table public.promotion_requests enable row level security;
drop policy if exists "Users create own promotion requests" on public.promotion_requests;
create policy "Users create own promotion requests"
  on public.promotion_requests for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "Users view own promotion requests" on public.promotion_requests;
create policy "Users view own promotion requests"
  on public.promotion_requests for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "KAVESO owner manages promotion requests" on public.promotion_requests;
create policy "KAVESO owner manages promotion requests"
  on public.promotion_requests for all to authenticated
  using (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.kaveso_app_owner o
    where o.singleton = true and o.owner_user_id = auth.uid()
  ));
-- Explicitly grant only the operations used by the customer and owner dashboards.
revoke all on public.promotion_requests from anon, authenticated;
grant select, insert, update on public.promotion_requests to authenticated;

comment on table public.promotion_requests is
  'Commercial service requests. Revenue totals include only requests manually marked paid by the designated KAVESO owner; no payment gateway is connected.';
