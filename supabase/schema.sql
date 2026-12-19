-- KAVESO Supabase database schema
-- Run this file in Supabase SQL Editor after creating a Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  account_type text not null default 'individual'
    check (account_type in ('individual','company','supplier','buyer','distributor','service_provider')),
  country text,
  preferred_language text default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text unique,
  description text,
  industry text,
  country text,
  city text,
  website text,
  contact_email text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  description text,
  category text,
  price numeric(14,2),
  currency char(3),
  created_at timestamptz not null default now()
);

create table if not exists public.trade_inquiries (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new','in_progress','closed')),
  created_at timestamptz not null default now()
);

create index if not exists companies_country_idx on public.companies(country);
create index if not exists companies_industry_idx on public.companies(industry);
create index if not exists products_category_idx on public.products(category);
create index if not exists inquiries_sender_idx on public.trade_inquiries(sender_id);

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.products enable row level security;
alter table public.trade_inquiries enable row level security;

-- Explicit least-privilege table grants; RLS policies below remain the row-level authority.
revoke all on public.profiles, public.companies, public.products, public.trade_inquiries from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.companies, public.products to anon, authenticated;
grant insert, update, delete on public.companies, public.products to authenticated;
grant select, insert, update on public.trade_inquiries to authenticated;



drop policy if exists "Profiles view own" on public.profiles;
create policy "Profiles view own" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "Profiles insert own" on public.profiles;
create policy "Profiles insert own" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Profiles update own" on public.profiles;
create policy "Profiles update own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Public visitors can discover verified businesses only.
drop policy if exists "Public can view companies" on public.companies;
drop policy if exists "Public can view verified companies" on public.companies;
create policy "Public can view verified companies" on public.companies
for select using (verification_status = 'verified');

-- Signed-in owners can still view and manage their own profiles while pending or rejected.
drop policy if exists "Owners view own companies" on public.companies;
create policy "Owners view own companies" on public.companies
for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owners create companies" on public.companies;
create policy "Owners create companies" on public.companies for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners update companies" on public.companies;
create policy "Owners update companies" on public.companies for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners delete companies" on public.companies;
create policy "Owners delete companies" on public.companies for delete to authenticated using (auth.uid() = owner_id);

-- Public visitors can view products only from verified companies.
-- Company owners retain access to their own products through the management policy below.
drop policy if exists "Public can view products" on public.products;
drop policy if exists "Public can view verified company products" on public.products;
create policy "Public can view verified company products" on public.products
for select using (
  exists (
    select 1 from public.companies c
    where c.id = company_id and c.verification_status = 'verified'
  )
);
drop policy if exists "Company owners manage products" on public.products;
create policy "Company owners manage products" on public.products for all to authenticated
using (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()))
with check (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()));

-- Buyers can read their own sent inquiries and submit new requests.
drop policy if exists "Users view own inquiries" on public.trade_inquiries;
create policy "Users view own inquiries" on public.trade_inquiries
for select to authenticated using (auth.uid() = sender_id);
drop policy if exists "Users create own inquiries" on public.trade_inquiries;
create policy "Users create own inquiries" on public.trade_inquiries
for insert to authenticated with check (
  auth.uid() = sender_id
  and (
    company_id is null
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.verification_status = 'verified'
    )
  )
);
-- The recipient company owner can read inquiries addressed to their company.
drop policy if exists "Company owners view received inquiries" on public.trade_inquiries;
create policy "Company owners view received inquiries" on public.trade_inquiries
for select to authenticated using (
  exists (
    select 1 from public.companies c
    where c.id = company_id and c.owner_id = auth.uid()
  )
);
-- Do not let senders rewrite inquiry status or recipient details through a broad update policy.
drop policy if exists "Users update own inquiries" on public.trade_inquiries;
drop policy if exists "Company owners update received inquiries" on public.trade_inquiries;


-- Company recipients may update only the status of inquiries addressed to their own company.
drop policy if exists "Company owners update received inquiries" on public.trade_inquiries;
create policy "Company owners update received inquiries" on public.trade_inquiries
for update to authenticated
using (exists (
  select 1 from public.companies c
  where c.id = company_id and c.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.companies c
  where c.id = company_id and c.owner_id = auth.uid()
));

create or replace function public.protect_trade_inquiry_updates()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id
      or new.sender_id is distinct from old.sender_id
      or new.company_id is distinct from old.company_id
      or new.subject is distinct from old.subject
      or new.message is distinct from old.message
      or new.created_at is distinct from old.created_at then
      raise exception 'Only the recipient company may change inquiry status';
    end if;
    if not exists (
      select 1 from public.companies c
      where c.id = old.company_id and c.owner_id = auth.uid()
    ) then
      raise exception 'Only the recipient company owner may update this inquiry';
    end if;
    if new.status not in ('in_progress', 'closed') then
      raise exception 'Invalid inquiry status transition';
    end if;
    if old.status = 'closed' and new.status <> 'closed' then
      raise exception 'Closed inquiries cannot be reopened';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_trade_inquiry_updates on public.trade_inquiries;
create trigger protect_trade_inquiry_updates
before update on public.trade_inquiries
for each row execute function public.protect_trade_inquiry_updates();

-- Automatically create a profile after email sign-up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, account_type)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    coalesce(new.raw_user_meta_data->>'account_type','individual')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Prevent company owners from assigning themselves a verification status or transferring ownership.
-- Administrative status changes should be performed from a trusted server-side/admin context.
create or replace function public.protect_company_review_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Company ownership cannot be changed by the profile owner';
    end if;
    if new.verification_status is distinct from old.verification_status then
      raise exception 'Verification status can only be changed by an administrator';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists protect_company_review_fields on public.companies;
create trigger protect_company_review_fields
before update on public.companies
for each row execute function public.protect_company_review_fields();
