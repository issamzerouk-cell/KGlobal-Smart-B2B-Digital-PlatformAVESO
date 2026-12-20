-- KAVESO Pi identity mapping. Access is restricted to trusted server-side code.
create table if not exists public.pi_identity_links (
  pi_uid text primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  pi_username text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.pi_identity_links enable row level security;
revoke all on table public.pi_identity_links from public, anon, authenticated;
grant all on table public.pi_identity_links to service_role;
comment on table public.pi_identity_links is 'Private mapping from server-verified Pi UID to Supabase Auth user. Manage only from trusted server code.';
