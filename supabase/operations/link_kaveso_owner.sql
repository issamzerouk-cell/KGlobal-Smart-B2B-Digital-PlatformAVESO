-- Run only after the intended KAVESO application owner has registered.
-- Replace OWNER_EMAIL_HERE with the exact email used for that KAVESO account.
-- Execute in the Supabase SQL Editor as the project administrator.
-- Backward-compatible repair for projects that applied an earlier owner-table migration.
alter table public.kaveso_app_owner
  add column if not exists email text;

do $
declare
  target_email text := lower(trim('OWNER_EMAIL_HERE'));
  target_user_id uuid;
begin
  if target_email = 'owner_email_here' or target_email = '' then
    raise exception 'Replace OWNER_EMAIL_HERE with the registered owner email before running this script.';
  end if;

  select id into target_user_id
  from auth.users
  where lower(email) = target_email;

  if target_user_id is null then
    raise exception 'No registered Supabase user was found for the supplied owner email. Register first, then rerun this script.';
  end if;

  update public.kaveso_app_owner
  set owner_user_id = target_user_id,
      email = target_email
  where singleton = true;

  if not found then
    raise exception 'The singleton KAVESO owner registry row was not found.';
  end if;
end
$$;

-- Verify that exactly the intended account is linked.
select owner_user_id, email
from public.kaveso_app_owner
where singleton = true;
