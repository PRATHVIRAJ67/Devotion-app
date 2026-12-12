import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { afterAll, beforeAll, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';

import { SUPABASE_DIR, createDatabase } from '../scripts/pglite';
import { generateTypes } from '../scripts/typegen';

const TYPES_PATH = path.join(
  SUPABASE_DIR,
  '..',
  'packages',
  'shared-types',
  'src',
  'database.types.ts',
);

let db: PGlite;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

it('database.types.ts is up to date with the migrations (run `pnpm db:types`)', async () => {
  const committed = (await readFile(TYPES_PATH, 'utf8')).replace(/\r\n/g, '\n');
  expect(await generateTypes(db)).toBe(committed);
});
