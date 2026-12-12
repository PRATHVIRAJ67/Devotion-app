-- Japa sessions, sankalpas (goals) and streaks. Clients may supply their own uuid `id` so sessions
-- recorded offline sync idempotently.

create table public.japa_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  mantra_id uuid references public.mantras (id) on delete set null,
  count integer not null check (count >= 0),
  malas integer not null default 0 check (malas >= 0),
  started_at timestamptz not null,
  ended_at timestamptz,
  constraint japa_sessions_time_order check (ended_at is null or ended_at >= started_at)
);

create index japa_sessions_user_started_idx on public.japa_sessions (user_id, started_at desc);
create index japa_sessions_mantra_id_idx on public.japa_sessions (mantra_id);

alter table public.japa_sessions enable row level security;

create policy "users manage their own japa sessions"
  on public.japa_sessions for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
create table public.sankalpas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  mantra_id uuid references public.mantras (id) on delete set null,
  target_count integer check (target_count > 0),   -- e.g. 1 lakh Om Namah Shivaya
  target_days integer check (target_days > 0),     -- e.g. 40-day Hanuman Chalisa
  start_date date not null default current_date,
  status text not null default 'active' check (status in ('active', 'completed', 'abandoned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sankalpas_has_target check (target_count is not null or target_days is not null)
);

create index sankalpas_user_id_idx on public.sankalpas (user_id);
create index sankalpas_mantra_id_idx on public.sankalpas (mantra_id);

create trigger sankalpas_set_updated_at
  before update on public.sankalpas
  for each row execute function private.set_updated_at();

alter table public.sankalpas enable row level security;

create policy "users manage their own sankalpas"
  on public.sankalpas for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
create table public.sankalpa_logs (
  sankalpa_id uuid not null references public.sankalpas (id) on delete cascade,
  date date not null,
  count integer not null default 0 check (count >= 0),
  primary key (sankalpa_id, date)
);

alter table public.sankalpa_logs enable row level security;

create policy "users manage logs of their own sankalpas"
  on public.sankalpa_logs for all
  to authenticated
  using (exists (
    select 1 from public.sankalpas s
    where s.id = sankalpa_logs.sankalpa_id and s.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.sankalpas s
    where s.id = sankalpa_logs.sankalpa_id and s.user_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------------
create table public.streaks (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  current integer not null default 0 check (current >= 0),
  longest integer not null default 0 check (longest >= 0),
  last_active_date date,
  constraint streaks_longest_gte_current check (longest >= current)
);

alter table public.streaks enable row level security;

create policy "users manage their own streak"
  on public.streaks for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
