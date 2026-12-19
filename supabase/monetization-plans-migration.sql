-- KAVESO monetization foundation.
-- Run this migration in Supabase SQL Editor when ready.
-- Prices intentionally remain NULL until the Pi Network/Core Team integration terms are confirmed.
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  plan_code text not null unique check (plan_code in ('free','business','professional','enterprise')),
  display_name text not null,
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  price_amount numeric(14,4),
  price_currency text,
  billing_interval text not null default 'monthly'
    check (billing_interval in ('monthly','yearly','custom','free')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (price_amount is null and price_currency is null)
    or (price_amount >= 0 and price_currency is not null and length(trim(price_currency)) between 2 and 12)
  )
);

create table if not exists public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending','under_review','approved','rejected','cancelled')),
  requested_payment_method text not null default 'pi_network_pending'
    check (requested_payment_method in ('pi_network_pending','other_pending')),
  user_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscription_requests_user_created_idx
  on public.subscription_requests(user_id, created_at desc);
create index if not exists subscription_requests_company_idx
  on public.subscription_requests(company_id);

alter table public.subscription_plans enable row level security;
alter table public.subscription_requests enable row level security;

drop policy if exists "Anyone can view active KAVESO plans" on public.subscription_plans;
create policy "Anyone can view active KAVESO plans"
  on public.subscription_plans for select
  using (is_active = true);

drop policy if exists "Users view own subscription requests" on public.subscription_requests;
create policy "Users view own subscription requests"
  on public.subscription_requests for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users create own subscription requests" on public.subscription_requests;
create policy "Users create own subscription requests"
  on public.subscription_requests for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.subscription_plans p
      where p.id = plan_id and p.is_active = true
    )
    and (
      company_id is null
      or exists (
        select 1 from public.companies c
        where c.id = company_id and c.owner_id = auth.uid()
      )
    )
  );

-- Start from an explicit least-privilege baseline rather than relying on project defaults.
revoke all on public.subscription_plans from anon, authenticated;
revoke all on public.subscription_requests from anon, authenticated;
grant select on public.subscription_plans to anon, authenticated;
grant select, insert on public.subscription_requests to authenticated;

insert into public.subscription_plans
  (plan_code, display_name, description, features, billing_interval, sort_order)
values
  ('free','FREE','A free starting presence for businesses.',
   '["Basic company profile","Standard directory discovery","Business inquiries"]'::jsonb,'free',1),
  ('business','BUSINESS','Enhanced company visibility and product showcases.',
   '["Enhanced company profile","Product and service showcases","Visibility insights"]'::jsonb,'monthly',2),
  ('professional','PROFESSIONAL','Advanced discovery, promotion and business analytics.',
   '["Premium visibility options","Advanced lead discovery","Business analytics","Promotional tools"]'::jsonb,'monthly',3),
  ('enterprise','GLOBAL ENTERPRISE','Tailored services for larger organizations.',
   '["Multiple business users","Multi-market services","Tailored intelligence","Dedicated support options"]'::jsonb,'custom',4)
on conflict (plan_code) do nothing;

-- Important:
-- * No payment is collected or confirmed by this migration.
-- * A subscription request is only an expression of interest, not an active paid subscription.
-- * Plan prices/currency remain unset until approved Pi integration requirements are known.
-- * Manage plan prices and approvals only through a trusted server/admin workflow, never from public client code.
