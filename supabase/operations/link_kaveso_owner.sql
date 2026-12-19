-- Run only after the intended KAVESO application owner has registered.
-- Replace OWNER_EMAIL_HERE with the exact email used for that KAVESO account.
-- Execute in the Supabase SQL Editor as the project administrator.
-- Backward-compatible repair for projects that applied an earlier owner-table migration.
alter table public.kaveso_app_owner
  add column if not exists email text;

do $kaveso$
declare
  target_email text := lower(trim('OWNER_EMAIL_HERE'));
  target_user_id uuid;
  existing_owner_user_id uuid;
  matching_users integer;
begin
  if target_email = 'owner_email_here' or target_email = '' then
    raise exception 'Replace OWNER_EMAIL_HERE with the registered owner email before running this script.';
  end if;

  select count(*), (array_agg(id))[1]
  into matching_users, target_user_id
  from auth.users
  where lower(email) = target_email;

  if matching_users <> 1 or target_user_id is null then
    raise exception 'Exactly one registered Supabase user must match the supplied owner email. Register first and verify the email.';
  end if;

  select owner_user_id into existing_owner_user_id
  from public.kaveso_app_owner
  where singleton = true
  for update;

  if not found then
    raise exception 'The singleton KAVESO owner registry row was not found.';
  end if;

  if existing_owner_user_id is not null and existing_owner_user_id <> target_user_id then
    raise exception 'The KAVESO owner registry is already linked to another account. Review the existing owner manually before changing it.';
  end if;

  update public.kaveso_app_owner
  set owner_user_id = target_user_id,
      email = target_email,
      updated_at = now()
  where singleton = true;
end
$kaveso$;

-- Verify that exactly the intended account is linked.
select owner_user_id, email
from public.kaveso_app_owner
where singleton = true;
