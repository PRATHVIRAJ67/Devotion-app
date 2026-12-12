-- Explicit Data API privileges.
--
-- Newer Supabase projects no longer grant anon/authenticated/service_role on every table created
-- in `public`, so each table states what each role may do. RLS still decides which rows.
-- Least privilege: anon only ever reads public content; nothing is writable without signing in.
-- Every new table in later migrations must add its grants here-style, or the API cannot see it
-- (the RLS tests run without default grants, so a missing grant fails them).

-- Server-side jobs (Workers with the secret key). service_role bypasses RLS.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Public, read-only reference content.
grant select on
  public.cities,
  public.deities,
  public.mantras,
  public.mantra_lines,
  public.playlists,
  public.gita_verses,
  public.vrat_rules,
  public.panchang_days,
  public.observances,
  public.deity_of_day,
  public.festivals
to anon, authenticated;

-- Profiles: read own row; update only the user-editable columns (granted in 000200, so `is_pro`
-- stays server-only). Rows are created by the auth.users trigger, never by clients.
grant select on public.profiles to authenticated;

-- Reports: users file and read their own; moderation happens server-side.
grant select, insert on public.content_reports to authenticated;

-- User-owned data; RLS limits every statement to the caller's own rows.
grant select, insert, update, delete on
  public.push_tokens,
  public.user_vrat_prefs,
  public.japa_sessions,
  public.sankalpas,
  public.sankalpa_logs,
  public.streaks,
  public.family_events,
  public.kuladevata,
  public.circles,
  public.circle_members
to authenticated;

-- Identity columns on user-owned tables.
grant usage, select on all sequences in schema public to authenticated;
