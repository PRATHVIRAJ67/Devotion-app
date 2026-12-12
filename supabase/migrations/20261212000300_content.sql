-- YouTube-first content. We store metadata only (video id, clip seconds, channel, lyric timings),
-- never media. `source_type = 'self_hosted'` (Cloudflare R2 + audio_url) is reserved as a drop-in
-- for licensed/own recordings later.

-- i18n columns are JSON objects keyed by language code and must always carry English.
-- coalesce matters: a NULL result would make the CHECK pass.
create or replace function private.is_i18n_text(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(value) = 'object' and jsonb_typeof(value -> 'en') = 'string',
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- deities
-- ---------------------------------------------------------------------------
create table public.deities (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  name_i18n jsonb not null check (private.is_i18n_text(name_i18n)),
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.deities enable row level security;

create policy "deities are readable by everyone"
  on public.deities for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- mantras
-- ---------------------------------------------------------------------------
create table public.mantras (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_i18n jsonb not null check (private.is_i18n_text(title_i18n)),
  deity_key text references public.deities (key) on update cascade on delete set null,
  category text not null
    check (category in ('mantra', 'stotra', 'chalisa', 'aarti', 'sahasranama', 'puja_step')),
  source_type text not null default 'youtube' check (source_type in ('youtube', 'self_hosted')),
  youtube_video_id text check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  start_sec integer check (start_sec >= 0),
  end_sec integer check (end_sec > 0),
  alt_video_ids text[] not null default '{}',
  channel_id text,
  channel_title text,
  duration_sec integer check (duration_sec > 0),
  is_embeddable boolean,
  last_checked_at timestamptz,
  audio_url text,
  is_top50 boolean not null default false,
  popularity integer not null default 0,
  tags text[] not null default '{}',
  source text,        -- where the lyrics/meaning came from (content accuracy)
  reviewed_by text,   -- who verified them
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mantras_clip_range check (start_sec is null or end_sec is null or end_sec > start_sec),
  constraint mantras_alt_video_ids_format check (
    array_to_string(alt_video_ids, ',') ~ '^([A-Za-z0-9_-]{11}(,[A-Za-z0-9_-]{11})*)?$'
  ),
  -- Unverified drafts may lack media; a published row must be playable.
  constraint mantras_published_has_media check (
    not published
    or (source_type = 'youtube' and youtube_video_id is not null)
    or (source_type = 'self_hosted' and audio_url is not null)
  )
);

create index mantras_deity_key_idx on public.mantras (deity_key);
create index mantras_published_popularity_idx on public.mantras (popularity desc) where published;

create trigger mantras_set_updated_at
  before update on public.mantras
  for each row execute function private.set_updated_at();

alter table public.mantras enable row level security;

create policy "published mantras are readable by everyone"
  on public.mantras for select
  to anon, authenticated
  using (published);

-- ---------------------------------------------------------------------------
-- mantra_lines (synced lyrics)
-- ---------------------------------------------------------------------------
create table public.mantra_lines (
  id uuid primary key default gen_random_uuid(),
  mantra_id uuid not null references public.mantras (id) on delete cascade,
  idx integer not null check (idx >= 0),
  start_ms integer check (start_ms >= 0),
  end_ms integer,
  text_sa text,
  text_hi text,
  text_kn text,
  text_ta text,
  text_te text,
  text_mr text,
  text_tcy text,
  phonetic_en text,
  iast text,
  meaning_i18n jsonb not null default '{}' check (jsonb_typeof(meaning_i18n) = 'object'),
  words jsonb not null default '[]' check (jsonb_typeof(words) = 'array'),  -- [{w, start_ms, end_ms, phonetic}]
  source text,
  reviewed_by text,
  constraint mantra_lines_timing check (start_ms is null or end_ms is null or end_ms > start_ms),
  constraint mantra_lines_mantra_idx_key unique (mantra_id, idx)
);

alter table public.mantra_lines enable row level security;

create policy "lines of published mantras are readable by everyone"
  on public.mantra_lines for select
  to anon, authenticated
  using (exists (
    select 1 from public.mantras m where m.id = mantra_lines.mantra_id and m.published
  ));

-- ---------------------------------------------------------------------------
-- playlists
-- ---------------------------------------------------------------------------
create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_i18n jsonb not null check (private.is_i18n_text(title_i18n)),
  kind text not null check (kind in ('commute', 'sleep', 'morning', 'festival')),
  items uuid[] not null default '{}',   -- ordered mantra ids
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.playlists enable row level security;

create policy "published playlists are readable by everyone"
  on public.playlists for select
  to anon, authenticated
  using (published);

-- ---------------------------------------------------------------------------
-- gita_verses (citations + RAG for the Phase 2 AI companion)
-- ---------------------------------------------------------------------------
create table public.gita_verses (
  id uuid primary key default gen_random_uuid(),
  chapter smallint not null check (chapter between 1 and 18),
  verse smallint not null check (verse >= 1),
  sanskrit text not null,
  iast text,
  translation_i18n jsonb not null default '{}' check (jsonb_typeof(translation_i18n) = 'object'),
  embedding extensions.vector(1024),
  source text,
  reviewed_by text,
  constraint gita_verses_chapter_verse_key unique (chapter, verse)
);

alter table public.gita_verses enable row level security;

create policy "gita verses are readable by everyone"
  on public.gita_verses for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- content_reports ("Report an error" on every mantra)
-- ---------------------------------------------------------------------------
create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  mantra_id uuid not null references public.mantras (id) on delete cascade,
  line_id uuid references public.mantra_lines (id) on delete set null,
  kind text not null check (kind in ('lyrics', 'meaning', 'phonetic', 'timing', 'video', 'other')),
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'resolved', 'rejected')),
  created_at timestamptz not null default now()
);

create index content_reports_mantra_id_idx on public.content_reports (mantra_id);
create index content_reports_user_id_idx on public.content_reports (user_id);

alter table public.content_reports enable row level security;

create policy "users file reports as themselves"
  on public.content_reports for insert
  to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');

create policy "users read their own reports"
  on public.content_reports for select
  to authenticated
  using (user_id = (select auth.uid()));
