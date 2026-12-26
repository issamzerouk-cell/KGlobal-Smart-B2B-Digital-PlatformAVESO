-- KAVESO travel + social foundation.
-- This migration creates social travel records and payment audit storage.
-- It does not claim live hotel inventory or confirmed supplier bookings.
begin;

create table if not exists public.kaveso_travel_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  bio text not null default '',
  home_city text not null default '',
  avatar_url text,
  interests text[] not null default '{}',
  visibility text not null default 'public' check (visibility in ('public','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kaveso_travel_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.kaveso_trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '',
  destination text not null check (char_length(destination) between 2 and 160),
  start_date date,
  end_date date,
  visibility text not null default 'public' check (visibility in ('public','followers','private')),
  status text not null default 'planned' check (status in ('planned','ongoing','completed','cancelled')),
  cover_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date >= start_date)
);

create table if not exists public.kaveso_travel_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid references public.kaveso_trips(id) on delete set null,
  body text not null check (char_length(body) between 1 and 5000),
  destination text,
  media_urls text[] not null default '{}',
  visibility text not null default 'public' check (visibility in ('public','followers','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kaveso_travel_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.kaveso_travel_posts(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.kaveso_travel_likes (
  post_id uuid not null references public.kaveso_travel_posts(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, owner_id)
);

create table if not exists public.kaveso_travel_saved_places (
  owner_id uuid not null references auth.users(id) on delete cascade,
  destination text not null check (char_length(destination) between 2 and 160),
  notes text not null default '',
  created_at timestamptz not null default now(),
  primary key (owner_id, destination)
);

-- This is a request to contact a hotel/provider, not a confirmed reservation.
-- Confirmation and payment must wait for supplier availability and a final quote.
create table if not exists public.kaveso_travel_booking_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  hotel_ref text not null,
  hotel_name text not null,
  check_in date not null,
  check_out date not null,
  guests integer not null default 1 check (guests between 1 and 20),
  message text not null default '',
  status text not null default 'pending' check (status in ('pending','quoted','accepted','rejected','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed')),
  quoted_amount numeric(18,8),
  quoted_currency text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out > check_in),
  check (quoted_amount is null or quoted_amount > 0)
);

-- Payment state is written by trusted server code only. No wallet secrets or
-- private keys are stored here. A request is not paid until Pi confirms completion.
create table if not exists public.kaveso_pi_travel_payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  booking_request_id uuid references public.kaveso_travel_booking_requests(id) on delete set null,
  pi_payment_id text not null unique,
  txid text unique,
  amount numeric(18,8) not null check (amount > 0),
  memo text not null,
  status text not null default 'created' check (status in ('created','approved','submitted','completed','cancelled','failed')),
  pi_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists kaveso_trips_owner_created_idx on public.kaveso_trips(owner_id, created_at desc);
create index if not exists kaveso_trips_destination_idx on public.kaveso_trips(destination);
create index if not exists kaveso_posts_created_idx on public.kaveso_travel_posts(created_at desc);
create index if not exists kaveso_posts_owner_created_idx on public.kaveso_travel_posts(owner_id, created_at desc);
create index if not exists kaveso_comments_post_idx on public.kaveso_travel_comments(post_id, created_at);
create index if not exists kaveso_follows_following_idx on public.kaveso_travel_follows(following_id, status);
create index if not exists kaveso_booking_requests_owner_idx on public.kaveso_travel_booking_requests(owner_id, created_at desc);
create index if not exists kaveso_pi_payments_owner_idx on public.kaveso_pi_travel_payments(owner_id, created_at desc);

alter table public.kaveso_travel_profiles enable row level security;
alter table public.kaveso_travel_follows enable row level security;
alter table public.kaveso_trips enable row level security;
alter table public.kaveso_travel_posts enable row level security;
alter table public.kaveso_travel_comments enable row level security;
alter table public.kaveso_travel_likes enable row level security;
alter table public.kaveso_travel_saved_places enable row level security;
alter table public.kaveso_travel_booking_requests enable row level security;
alter table public.kaveso_pi_travel_payments enable row level security;

drop policy if exists "Travel profiles public or own" on public.kaveso_travel_profiles;
create policy "Travel profiles public or own" on public.kaveso_travel_profiles
for select to anon, authenticated using (visibility = 'public' or auth.uid() = user_id);
drop policy if exists "Travel profile owner insert" on public.kaveso_travel_profiles;
create policy "Travel profile owner insert" on public.kaveso_travel_profiles
for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Travel profile owner update" on public.kaveso_travel_profiles;
create policy "Travel profile owner update" on public.kaveso_travel_profiles
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Travel follows participants read" on public.kaveso_travel_follows;
create policy "Travel follows participants read" on public.kaveso_travel_follows
for select to authenticated using (auth.uid() in (follower_id, following_id));
drop policy if exists "Travel follow owner create" on public.kaveso_travel_follows;
create policy "Travel follow owner create" on public.kaveso_travel_follows
for insert to authenticated with check (auth.uid() = follower_id);
drop policy if exists "Travel follow owner update" on public.kaveso_travel_follows;
create policy "Travel follow owner update" on public.kaveso_travel_follows
for update to authenticated using (auth.uid() in (follower_id, following_id))
with check (auth.uid() in (follower_id, following_id));
drop policy if exists "Travel follow owner delete" on public.kaveso_travel_follows;
create policy "Travel follow owner delete" on public.kaveso_travel_follows
for delete to authenticated using (auth.uid() = follower_id or auth.uid() = following_id);

drop policy if exists "Trips visible by audience" on public.kaveso_trips;
create policy "Trips visible by audience" on public.kaveso_trips
for select to anon, authenticated using (
  visibility = 'public'
  or owner_id = auth.uid()
  or (visibility = 'followers' and exists (
    select 1 from public.kaveso_travel_follows f
    where f.follower_id = auth.uid() and f.following_id = owner_id and f.status = 'accepted'
  ))
);
drop policy if exists "Trip owner insert" on public.kaveso_trips;
create policy "Trip owner insert" on public.kaveso_trips for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Trip owner update" on public.kaveso_trips;
create policy "Trip owner update" on public.kaveso_trips for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Trip owner delete" on public.kaveso_trips;
create policy "Trip owner delete" on public.kaveso_trips for delete to authenticated using (auth.uid() = owner_id);

drop policy if exists "Travel posts visible by audience" on public.kaveso_travel_posts;
create policy "Travel posts visible by audience" on public.kaveso_travel_posts
for select to anon, authenticated using (
  visibility = 'public'
  or owner_id = auth.uid()
  or (visibility = 'followers' and exists (
    select 1 from public.kaveso_travel_follows f
    where f.follower_id = auth.uid() and f.following_id = owner_id and f.status = 'accepted'
  ))
);
drop policy if exists "Travel post owner insert" on public.kaveso_travel_posts;
create policy "Travel post owner insert" on public.kaveso_travel_posts for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Travel post owner update" on public.kaveso_travel_posts;
create policy "Travel post owner update" on public.kaveso_travel_posts for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Travel post owner delete" on public.kaveso_travel_posts;
create policy "Travel post owner delete" on public.kaveso_travel_posts for delete to authenticated using (auth.uid() = owner_id);

drop policy if exists "Travel comments visible with post" on public.kaveso_travel_comments;
create policy "Travel comments visible with post" on public.kaveso_travel_comments
for select to anon, authenticated using (exists (
  select 1 from public.kaveso_travel_posts p where p.id = post_id
));
drop policy if exists "Travel comment owner insert" on public.kaveso_travel_comments;
create policy "Travel comment owner insert" on public.kaveso_travel_comments for insert to authenticated
with check (auth.uid() = owner_id and exists (
  select 1 from public.kaveso_travel_posts p where p.id = post_id
));
drop policy if exists "Travel comment owner delete" on public.kaveso_travel_comments;
create policy "Travel comment owner delete" on public.kaveso_travel_comments
for delete to authenticated using (auth.uid() = owner_id);

drop policy if exists "Travel likes visible with post" on public.kaveso_travel_likes;
create policy "Travel likes visible with post" on public.kaveso_travel_likes
for select to anon, authenticated using (exists (
  select 1 from public.kaveso_travel_posts p where p.id = post_id
));
drop policy if exists "Travel like owner insert" on public.kaveso_travel_likes;
create policy "Travel like owner insert" on public.kaveso_travel_likes
for insert to authenticated with check (auth.uid() = owner_id and exists (
  select 1 from public.kaveso_travel_posts p where p.id = post_id
));
drop policy if exists "Travel like owner delete" on public.kaveso_travel_likes;
create policy "Travel like owner delete" on public.kaveso_travel_likes
for delete to authenticated using (auth.uid() = owner_id);

drop policy if exists "Saved places owner only" on public.kaveso_travel_saved_places;
create policy "Saved places owner only" on public.kaveso_travel_saved_places
for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Booking requests owner only" on public.kaveso_travel_booking_requests;
drop policy if exists "Booking requests owner or KAVESO admin read" on public.kaveso_travel_booking_requests;
create policy "Booking requests owner or KAVESO admin read" on public.kaveso_travel_booking_requests
for select to authenticated using (
  auth.uid() = owner_id
  or exists (select 1 from public.kaveso_app_owner o where o.singleton = true and o.owner_user_id = auth.uid())
);
drop policy if exists "Booking requests owner create" on public.kaveso_travel_booking_requests;
create policy "Booking requests owner create" on public.kaveso_travel_booking_requests
for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Booking requests owner cancel" on public.kaveso_travel_booking_requests;
create policy "Booking requests owner cancel" on public.kaveso_travel_booking_requests
for update to authenticated using (auth.uid() = owner_id and status = 'pending')
with check (auth.uid() = owner_id and status = 'cancelled');
drop policy if exists "KAVESO owner manages travel quotes" on public.kaveso_travel_booking_requests;
create policy "KAVESO owner manages travel quotes" on public.kaveso_travel_booking_requests
for update to authenticated
using (exists (select 1 from public.kaveso_app_owner o where o.singleton = true and o.owner_user_id = auth.uid()))
with check (
  exists (select 1 from public.kaveso_app_owner o where o.singleton = true and o.owner_user_id = auth.uid())
  and status in ('pending','quoted','accepted','rejected','cancelled')
);

-- Authenticated users may cancel their own pending requests; only trusted server code
-- may change payment_status after Pi confirms blockchain completion.
revoke update on public.kaveso_travel_booking_requests from authenticated;
grant update (status, quoted_amount, quoted_currency, updated_at) on public.kaveso_travel_booking_requests to authenticated;

drop policy if exists "Pi travel payments owner read" on public.kaveso_pi_travel_payments;
create policy "Pi travel payments owner read" on public.kaveso_pi_travel_payments
for select to authenticated using (auth.uid() = owner_id);

revoke all on public.kaveso_pi_travel_payments from anon, authenticated;
grant select on public.kaveso_pi_travel_payments to authenticated;
grant all on public.kaveso_pi_travel_payments to service_role;

commit;
