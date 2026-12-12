import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { SUPABASE_DIR, createDatabase } from './pglite';
import { generateTypes } from './typegen';

export const TYPES_PATH = path.join(
  SUPABASE_DIR,
  '..',
  'packages',
  'shared-types',
  'src',
  'database.types.ts',
);

const db = await createDatabase();
try {
  await writeFile(TYPES_PATH, await generateTypes(db), 'utf8');
  console.log(`Wrote ${path.relative(process.cwd(), TYPES_PATH)}`);
} finally {
  await db.close();
}
