-- KAVESO owner audit trail for company verification status changes.
-- Records only changes made after this migration is applied.

create table if not exists public.kaveso_owner_audit_log (
  id bigint generated always as identity primary key,
  company_id uuid,
  company_name text not null,
  old_status text,
  new_status text not null,
  actor_user_id uuid,
  changed_at timestamptz not null default now()
);

alter table public.kaveso_owner_audit_log enable row level security;

revoke all on table public.kaveso_owner_audit_log from anon, authenticated;
grant select on table public.kaveso_owner_audit_log to authenticated;

drop policy if exists "KAVESO owner can read audit log" on public.kaveso_owner_audit_log;
create policy "KAVESO owner can read audit log"
on public.kaveso_owner_audit_log
for select
to authenticated
using (public.is_kaveso_app_owner());

create or replace function public.log_kaveso_company_review_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.verification_status is distinct from old.verification_status then
    insert into public.kaveso_owner_audit_log
      (company_id, company_name, old_status, new_status, actor_user_id)
    values
      (new.id, coalesce(new.name, 'Unnamed company'),
       old.verification_status, new.verification_status, auth.uid());
  end if;
  return new;
end;
$;

-- This SECURITY DEFINER routine is trigger-only; clients must not execute it directly.
revoke all on function public.log_kaveso_company_review_change() from public;

drop trigger if exists kaveso_company_review_audit_trigger on public.companies;
create trigger kaveso_company_review_audit_trigger
after update of verification_status on public.companies
for each row
execute function public.log_kaveso_company_review_change();
