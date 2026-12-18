-- Apply once in Supabase SQL Editor to secure company profile management.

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
