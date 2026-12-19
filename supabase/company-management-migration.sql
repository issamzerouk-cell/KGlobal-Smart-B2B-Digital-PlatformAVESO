-- Apply in Supabase SQL Editor to secure company profile management and privacy.
-- Safe to re-run.

-- Explicitly enable row-level security even on databases created before the
-- current schema.sql. Policies do not protect rows while RLS is disabled.
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.products enable row level security;
alter table public.trade_inquiries enable row level security;

-- Public visitors can discover verified businesses only.
drop policy if exists "Public can view companies" on public.companies;
drop policy if exists "Public can view verified companies" on public.companies;
create policy "Public can view verified companies" on public.companies
for select using (verification_status = 'verified');

-- Owners retain access to their own pending, verified, or rejected profiles.
drop policy if exists "Owners view own companies" on public.companies;
create policy "Owners view own companies" on public.companies
for select to authenticated using (auth.uid() = owner_id);

-- Public visitors can view products only when their company is verified.
-- Owners can still manage their own products through the company-owner policy.
drop policy if exists "Public can view products" on public.products;
drop policy if exists "Public can view verified company products" on public.products;
create policy "Public can view verified company products" on public.products
for select using (
  exists (
    select 1 from public.companies c
    where c.id = company_id and c.verification_status = 'verified'
  )
);

-- Buyers can read their own sent inquiries and submit new requests.

-- Explicit least-privilege table grants; RLS policies below remain the row-level authority.
revoke all on public.profiles, public.companies, public.products, public.trade_inquiries from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.companies, public.products to anon, authenticated;
grant insert, update, delete on public.companies, public.products to authenticated;
grant select, insert, update on public.trade_inquiries to authenticated;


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

-- Prevent owners from changing ownership or self-assigning verification status.
create or replace function public.protect_company_review_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  is_app_owner boolean := false;
begin
  if auth.uid() is not null then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Company ownership cannot be changed by the profile owner';
    end if;
    if new.verification_status is distinct from old.verification_status then
      -- Keep this migration safe to re-run after the owner-review migration.
      -- Resolve the owner helper dynamically because it is added by a later migration.
      if to_regprocedure('public.is_kaveso_app_owner()') is not null then
        execute 'select public.is_kaveso_app_owner()' into is_app_owner;
      end if;
      if not is_app_owner then
        raise exception 'Verification status can only be changed by the KAVESO application owner';
      end if;
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists protect_company_review_fields on public.companies;
drop trigger if exists protect_company_review_fields_trigger on public.companies;
create trigger protect_company_review_fields
before update on public.companies
for each row execute function public.protect_company_review_fields();

drop trigger if exists protect_company_review_fields on public.companies;
create trigger protect_company_review_fields
before update on public.companies
for each row execute function public.protect_company_review_fields();
