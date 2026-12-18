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
