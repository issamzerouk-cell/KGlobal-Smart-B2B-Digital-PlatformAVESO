-- KAVESO owner-only company verification controls.
-- Additive migration: preserves all existing company and user records.
-- Requires the existing kaveso_app_owner(singleton, owner_user_id) owner registry.

create or replace function public.is_kaveso_app_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.kaveso_app_owner
    where singleton = true
      and owner_user_id = auth.uid()
  );
$$;

revoke all on function public.is_kaveso_app_owner() from public;
grant execute on function public.is_kaveso_app_owner() to authenticated;

drop policy if exists "KAVESO owner can review all companies" on public.companies;
create policy "KAVESO owner can review all companies"
on public.companies
for select
to authenticated
using (public.is_kaveso_app_owner());

drop policy if exists "KAVESO owner can update company review status" on public.companies;
create policy "KAVESO owner can update company review status"
on public.companies
for update
to authenticated
using (public.is_kaveso_app_owner())
with check (public.is_kaveso_app_owner());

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
    if new.verification_status is distinct from old.verification_status
       and not public.is_kaveso_app_owner() then
      raise exception 'Verification status can only be changed by the KAVESO application owner';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

-- Replace either legacy/base-schema trigger name so only one guard runs per update.
drop trigger if exists protect_company_review_fields on public.companies;
drop trigger if exists protect_company_review_fields_trigger on public.companies;
create trigger protect_company_review_fields_trigger
before update on public.companies
for each row
execute function public.protect_company_review_fields();
