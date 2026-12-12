-- Panchang cache, vrat rules (data, not if-else), observances, deity of the day, reminder prefs.
-- The app computes panchang on-device with the same packages/panchang-core; these tables are the
-- Worker's precomputed cache and the input for push scheduling.

-- ---------------------------------------------------------------------------
-- vrat_rules
-- ---------------------------------------------------------------------------
create table public.vrat_rules (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  name_i18n jsonb not null check (private.is_i18n_text(name_i18n)),
  tithi integer[] not null check (cardinality(tithi) > 0 and 1 <= all (tithi) and 30 >= all (tithi)),
  paksha text check (paksha in ('shukla', 'krishna')),
  masa text,             -- null = every lunar month
  kaal text not null
    check (kaal in ('sunrise', 'arunodaya', 'madhyahna', 'aparahna', 'pradosh', 'nishita', 'moonrise')),
  tradition_scope text not null default 'all'
    check (tradition_scope in ('all', 'amanta', 'purnimanta', 'smarta', 'vaishnava')),
  notes_i18n jsonb not null default '{}' check (jsonb_typeof(notes_i18n) = 'object')
);

alter table public.vrat_rules enable row level security;

create policy "vrat rules are readable by everyone"
  on public.vrat_rules for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- panchang_days (precomputed per city per civil date)
-- ---------------------------------------------------------------------------
create table public.panchang_days (
  city_id integer not null references public.cities (id) on delete cascade,
  date date not null,
  sunrise timestamptz not null,
  sunset timestamptz not null,
  moonrise timestamptz,          -- null on days the moon does not rise
  moonset timestamptz,
  tithi_at_sunrise smallint not null check (tithi_at_sunrise between 1 and 30),
  tithi_spans jsonb not null check (jsonb_typeof(tithi_spans) = 'array'),  -- [{tithi, start, end}]
  nakshatra jsonb not null,
  yoga jsonb not null,
  karana jsonb not null,
  masa_amanta text not null,
  masa_purnimanta text not null,
  is_adhik boolean not null default false,
  paksha text not null check (paksha in ('shukla', 'krishna')),
  rahu_kaal tstzrange not null,
  yamaganda tstzrange not null,
  gulika tstzrange not null,
  abhijit tstzrange,
  choghadiya jsonb not null check (jsonb_typeof(choghadiya) = 'object'),
  engine_version text not null,  -- panchang-core version that produced the row
  computed_at timestamptz not null default now(),
  primary key (city_id, date),
  constraint panchang_days_sun_order check (sunset > sunrise)
);

alter table public.panchang_days enable row level security;

create policy "panchang is readable by everyone"
  on public.panchang_days for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- observances (which civil date to observe each vrat, with the one-line "why")
-- ---------------------------------------------------------------------------
create table public.observances (
  city_id integer not null references public.cities (id) on delete cascade,
  date date not null,
  vrat_key text not null references public.vrat_rules (key) on update cascade on delete cascade,
  reason_i18n jsonb not null check (private.is_i18n_text(reason_i18n)),
  parana jsonb,                  -- Ekadashi: {start, end}
  engine_version text not null,
  computed_at timestamptz not null default now(),
  primary key (city_id, date, vrat_key)
);

create index observances_vrat_key_idx on public.observances (vrat_key);
create index observances_city_date_idx on public.observances (city_id, date);

alter table public.observances enable row level security;

create policy "observances are readable by everyone"
  on public.observances for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- deity_of_day (several deities per weekday, ordered)
-- ---------------------------------------------------------------------------
create table public.deity_of_day (
  weekday smallint not null check (weekday between 0 and 6),  -- 0 = Sunday
  deity_key text not null references public.deities (key) on update cascade on delete cascade,
  mantra_id uuid references public.mantras (id) on delete set null,
  sort smallint not null default 0,
  primary key (weekday, deity_key)
);

create index deity_of_day_mantra_id_idx on public.deity_of_day (mantra_id);

alter table public.deity_of_day enable row level security;

create policy "deity of the day is readable by everyone"
  on public.deity_of_day for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- user_vrat_prefs (reminders: evening before + morning of; null disables that reminder)
-- ---------------------------------------------------------------------------
create table public.user_vrat_prefs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  vrat_key text not null references public.vrat_rules (key) on update cascade on delete cascade,
  enabled boolean not null default true,
  remind_evening_time time default '19:00',
  remind_morning_offset_min integer default 30
    check (remind_morning_offset_min between 0 and 240),   -- minutes before local sunrise
  primary key (user_id, vrat_key)
);

create index user_vrat_prefs_vrat_key_idx on public.user_vrat_prefs (vrat_key);

alter table public.user_vrat_prefs enable row level security;

create policy "users manage their own vrat preferences"
  on public.user_vrat_prefs for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
