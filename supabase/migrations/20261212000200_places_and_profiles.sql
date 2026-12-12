-- Places, user profiles and push tokens.

-- ---------------------------------------------------------------------------
-- cities (seeded with Indian + NRI cities in build step 3)
-- ---------------------------------------------------------------------------
create table public.cities (
  id integer generated always as identity primary key,
  name text not null,
  state text,
  country text not null check (country ~ '^[A-Z]{2}$'),  -- ISO 3166-1 alpha-2
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  timezone text not null,                                -- IANA, e.g. Asia/Kolkata
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_active boolean not null default true,               -- cron precomputes panchang for active cities
  created_at timestamptz not null default now()
);

comment on table public.cities is 'Cities with coordinates and IANA timezone; public read.';

alter table public.cities enable row level security;

create policy "cities are readable by everyone"
  on public.cities for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users, created by trigger)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  language text not null default 'en'
    check (language in ('en', 'hi', 'kn', 'ta', 'te', 'mr', 'sa')),
  tradition text check (tradition in ('amanta', 'purnimanta')),
  ekadashi_school text not null default 'smarta'
    check (ekadashi_school in ('smarta', 'vaishnava')),
  city_id integer references public.cities (id) on delete set null,
  lat double precision check (lat between -90 and 90),
  lon double precision check (lon between -180 and 180),
  timezone text,
  onboarding_done boolean not null default false,
  is_pro boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_lat_lon_together check ((lat is null) = (lon is null))
);

comment on column public.profiles.is_pro is
  'Set only by the server (RevenueCat webhook via service role); users cannot update it.';

create index profiles_city_id_idx on public.profiles (city_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;

create policy "users read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Profiles are created by the trigger below and removed by the auth.users cascade, so clients get
-- no INSERT/DELETE. UPDATE is limited to the user-editable columns (is_pro is server-only).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (
  display_name, language, tradition, ekadashi_school, city_id, lat, lon, timezone, onboarding_done
) on public.profiles to authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ), 80)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- push_tokens (Expo push tokens)
-- ---------------------------------------------------------------------------
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  expo_token text not null unique check (expo_token ~ '^(ExponentPushToken|ExpoPushToken)\[.+\]$'),
  platform text not null check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_id_idx on public.push_tokens (user_id);

create trigger push_tokens_set_updated_at
  before update on public.push_tokens
  for each row execute function private.set_updated_at();

alter table public.push_tokens enable row level security;

create policy "users manage their own push tokens"
  on public.push_tokens for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
