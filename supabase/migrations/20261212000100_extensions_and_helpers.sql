-- Extensions, a private schema for helper functions, and shared trigger functions.
-- Business logic lives in Cloudflare Workers; the database owns integrity and access control.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists vector with schema extensions;

-- Helpers here are not exposed through the Data API (only `public` is).
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
