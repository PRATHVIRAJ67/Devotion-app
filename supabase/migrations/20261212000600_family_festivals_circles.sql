-- Phase 1.5+ tables, created now so the schema and generated types are stable from day one.

-- ---------------------------------------------------------------------------
-- family_events (Tithi-based birthdays, Shraddha, anniversaries)
-- ---------------------------------------------------------------------------
create table public.family_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  person_name text not null check (char_length(person_name) between 1 and 80),
  relation text check (char_length(relation) <= 40),
  kind text not null check (kind in ('birthday', 'shraddha', 'anniversary')),
  gregorian_date date not null,
  time_of_birth time,
  birth_city_id integer references public.cities (id) on delete set null,
  lunar_tithi smallint check (lunar_tithi between 1 and 30),
  lunar_masa text,
  nakshatra smallint check (nakshatra between 1 and 27),
  tradition text check (tradition in ('amanta', 'purnimanta')),
  remind boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index family_events_user_id_idx on public.family_events (user_id);
create index family_events_birth_city_id_idx on public.family_events (birth_city_id);

create trigger family_events_set_updated_at
  before update on public.family_events
  for each row execute function private.set_updated_at();

alter table public.family_events enable row level security;

create policy "users manage their own family events"
  on public.family_events for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- festivals (samagri checklist + guided puja steps mapped to YouTube segments)
-- ---------------------------------------------------------------------------
create table public.festivals (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_i18n jsonb not null check (private.is_i18n_text(name_i18n)),
  vrat_key text references public.vrat_rules (key) on update cascade on delete set null,
  samagri jsonb not null default '[]' check (jsonb_typeof(samagri) = 'array'),
  puja_steps jsonb not null default '[]' check (jsonb_typeof(puja_steps) = 'array'),
    -- [{title, mantra_id, start_sec, end_sec, instructions_i18n}]
  affiliate_links jsonb not null default '[]' check (jsonb_typeof(affiliate_links) = 'array'),
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create index festivals_vrat_key_idx on public.festivals (vrat_key);

alter table public.festivals enable row level security;

create policy "published festivals are readable by everyone"
  on public.festivals for select
  to anon, authenticated
  using (published);

-- ---------------------------------------------------------------------------
-- circles (Family Sankalpa Circles) — members only
-- ---------------------------------------------------------------------------
create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index circles_owner_id_idx on public.circles (owner_id);

create table public.circle_members (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

create index circle_members_user_id_idx on public.circle_members (user_id);

-- SECURITY DEFINER helpers avoid recursive RLS between circles and circle_members.
create or replace function private.is_circle_member(p_circle_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = p_circle_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_circle_owner(p_circle_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circles c
    where c.id = p_circle_id and c.owner_id = (select auth.uid())
  );
$$;

revoke execute on function private.is_circle_member(uuid) from public, anon;
revoke execute on function private.is_circle_owner(uuid) from public, anon;
grant execute on function private.is_circle_member(uuid) to authenticated;
grant execute on function private.is_circle_owner(uuid) to authenticated;

-- The owner is always a member.
create or replace function private.add_circle_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.circle_members (circle_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (circle_id, user_id) do update set role = 'owner';
  return new;
end;
$$;

revoke execute on function private.add_circle_owner_membership() from public, anon, authenticated;

create trigger circles_add_owner_membership
  after insert on public.circles
  for each row execute function private.add_circle_owner_membership();

alter table public.circles enable row level security;
alter table public.circle_members enable row level security;

create policy "members read their circles"
  on public.circles for select
  to authenticated
  using (owner_id = (select auth.uid()) or private.is_circle_member(id));

create policy "users create circles they own"
  on public.circles for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "owners update their circles"
  on public.circles for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "owners delete their circles"
  on public.circles for delete
  to authenticated
  using (owner_id = (select auth.uid()));

create policy "members read fellow members"
  on public.circle_members for select
  to authenticated
  using (private.is_circle_member(circle_id));

create policy "owners add members"
  on public.circle_members for insert
  to authenticated
  with check (private.is_circle_owner(circle_id) and role <> 'owner');

create policy "owners change member roles"
  on public.circle_members for update
  to authenticated
  using (private.is_circle_owner(circle_id))
  with check (private.is_circle_owner(circle_id) and role <> 'owner');

create policy "members leave, owners remove"
  on public.circle_members for delete
  to authenticated
  using (user_id = (select auth.uid()) or private.is_circle_owner(circle_id));

-- ---------------------------------------------------------------------------
-- kuladevata (family deity / home altar photo; private storage)
-- ---------------------------------------------------------------------------
create table public.kuladevata (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  deity_name text not null check (char_length(deity_name) between 1 and 80),
  photo_path text,   -- object path inside the private `kuladevata` bucket: <user_id>/<file>
  updated_at timestamptz not null default now(),
  constraint kuladevata_photo_in_own_folder check (
    photo_path is null or split_part(photo_path, '/', 1) = user_id::text
  )
);

create trigger kuladevata_set_updated_at
  before update on public.kuladevata
  for each row execute function private.set_updated_at();

alter table public.kuladevata enable row level security;

create policy "users manage their own kuladevata"
  on public.kuladevata for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
