-- Apply in Supabase SQL Editor to secure company profile management and privacy.
-- Safe to re-run.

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

-- Prevent owners from changing ownership or self-assigning verification status.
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
