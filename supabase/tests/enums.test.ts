import type { PGlite } from '@electric-sql/pglite';
import {
  CIRCLE_ROLES,
  CONTENT_REPORT_KINDS,
  EKADASHI_SCHOOLS,
  FAMILY_EVENT_KINDS,
  KAALS,
  MANTRA_CATEGORIES,
  MEDIA_SOURCE_TYPES,
  PAKSHAS,
  PLAYLIST_KINDS,
  PUSH_PLATFORMS,
  SANKALPA_STATUSES,
  TRADITIONS,
  TRADITION_SCOPES,
  UI_LANGUAGES,
} from '@mantra/shared-types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDatabase } from '../scripts/pglite';

let db: PGlite;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

/** Values allowed by `check (column in (...))` on public.<table>.<column>. */
async function allowedValues(table: string, column: string): Promise<string[]> {
  const { rows } = await db.query<{ definition: string }>(
    `select pg_get_constraintdef(con.oid) as definition
     from pg_constraint con
     join pg_class c on c.oid = con.conrelid
     join pg_namespace n on n.oid = c.relnamespace
     join pg_attribute a on a.attrelid = c.oid and a.attnum = any (con.conkey)
     where n.nspname = 'public' and c.relname = $1 and a.attname = $2
       and con.contype = 'c' and cardinality(con.conkey) = 1`,
    [table, column],
  );
  const inList = rows.map((r) => r.definition).find((d) => d.includes('ANY (ARRAY['));
  if (!inList) throw new Error(`no IN-list check constraint on ${table}.${column}`);
  return [...inList.matchAll(/'([^']+)'::text/g)].map((m) => m[1]!);
}

const CASES: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['profiles', 'language', UI_LANGUAGES],
  ['profiles', 'tradition', TRADITIONS],
  ['profiles', 'ekadashi_school', EKADASHI_SCHOOLS],
  ['family_events', 'tradition', TRADITIONS],
  ['family_events', 'kind', FAMILY_EVENT_KINDS],
  ['vrat_rules', 'paksha', PAKSHAS],
  ['panchang_days', 'paksha', PAKSHAS],
  ['vrat_rules', 'kaal', KAALS],
  ['vrat_rules', 'tradition_scope', TRADITION_SCOPES],
  ['mantras', 'category', MANTRA_CATEGORIES],
  ['mantras', 'source_type', MEDIA_SOURCE_TYPES],
  ['playlists', 'kind', PLAYLIST_KINDS],
  ['circle_members', 'role', CIRCLE_ROLES],
  ['push_tokens', 'platform', PUSH_PLATFORMS],
  ['sankalpas', 'status', SANKALPA_STATUSES],
  ['content_reports', 'kind', CONTENT_REPORT_KINDS],
];

describe('shared-types enums match database CHECK constraints', () => {
  it.each(CASES)('%s.%s', async (table, column, values) => {
    expect(await allowedValues(table, column)).toEqual([...values]);
  });
});
