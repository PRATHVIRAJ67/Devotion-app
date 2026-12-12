import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDatabase } from '../scripts/pglite';

// Hosted Supabase grants nothing on new public tables, so a table without explicit grants is
// invisible to the Data API ("permission denied" even with the secret key).

let db: PGlite;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

async function tablesMissing(role: string, privilege: string): Promise<string[]> {
  const { rows } = await db.query<{ table: string }>(
    `select c.relname as table
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and not has_table_privilege($1, c.oid, $2)
      order by 1`,
    [role, privilege],
  );
  return rows.map((row) => row.table);
}

describe('Data API grants', () => {
  it('give the service role full access to every public table', async () => {
    for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) {
      expect(await tablesMissing('service_role', privilege), privilege).toEqual([]);
    }
  });

  it('let signed-in users read every public table (RLS picks the rows)', async () => {
    expect(await tablesMissing('authenticated', 'SELECT')).toEqual([]);
  });

  it('never let anon write anything', async () => {
    const { rows } = await db.query<{ table: string }>(
      `select c.relname as table
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r'
          and (has_table_privilege('anon', c.oid, 'INSERT')
            or has_table_privilege('anon', c.oid, 'UPDATE')
            or has_table_privilege('anon', c.oid, 'DELETE'))`,
    );
    expect(rows).toEqual([]);
  });

  it('enable RLS on every public table', async () => {
    const { rows } = await db.query<{ table: string }>(
      `select c.relname as table
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(rows).toEqual([]);
  });
});
