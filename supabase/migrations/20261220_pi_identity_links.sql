-- KAVESO Pi identity mapping.
-- Rows are server-managed only; browser clients receive no direct table policies.
create table if not exists public.pi_identity_links (
  pi_uid text primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  pi_username text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pi_identity_links enable row level security;

comment on table public.pi_identity_links is
  'Private mapping from a server-verified Pi UID to its internal Supabase Auth user. Manage only from trusted server code using the service role.';
