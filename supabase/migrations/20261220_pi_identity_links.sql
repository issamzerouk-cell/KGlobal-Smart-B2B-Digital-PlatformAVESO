-- KAVESO Pi identity mapping.
-- Only trusted server code using the service-role key may access this table.
-- Safe to re-run; also completes the earlier CTAS-based setup.

create table if not exists public.pi_identity_links (
  pi_uid text primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  pi_username text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pi_identity_links
  add column if not exists pi_uid text,
  add column if not exists user_id uuid,
  add column if not exists pi_username text,
  add column if not exists created_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now();

alter table public.pi_identity_links
  alter column pi_uid set not null,
  alter column user_id set not null,
  alter column pi_username set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.pi_identity_links'::regclass and contype = 'p') then
    alter table public.pi_identity_links add constraint pi_identity_links_pkey primary key (pi_uid);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.pi_identity_links'::regclass
      and contype = 'u'
      and conkey = ARRAY[(select attnum from pg_attribute where attrelid = 'public.pi_identity_links'::regclass and attname = 'user_id')]::smallint[]) then
    alter table public.pi_identity_links add constraint pi_identity_links_user_id_key unique (user_id);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.pi_identity_links'::regclass
      and contype = 'f'
      and confrelid = 'auth.users'::regclass
      and conkey = ARRAY[(select attnum from pg_attribute where attrelid = 'public.pi_identity_links'::regclass and attname = 'user_id')]::smallint[]) then
    alter table public.pi_identity_links add constraint pi_identity_links_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
end
$$;

alter table public.pi_identity_links enable row level security;
revoke all on table public.pi_identity_links from public, anon, authenticated;
grant all on table public.pi_identity_links to service_role;

comment on table public.pi_identity_links is
  'Private mapping from a server-verified Pi UID to its internal Supabase Auth user. Manage only from trusted server code using the service role.';
