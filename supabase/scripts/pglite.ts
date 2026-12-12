import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';

export const SUPABASE_DIR = fileURLToPath(new URL('..', import.meta.url));
export const MIGRATIONS_DIR = path.join(SUPABASE_DIR, 'migrations');
const SHIM_PATH = path.join(SUPABASE_DIR, 'scripts', 'supabase-shim.sql');
const SEED_PATH = path.join(SUPABASE_DIR, 'seed.sql');

export async function migrationFiles(): Promise<string[]> {
  const names = await readdir(MIGRATIONS_DIR);
  return names
    .filter((name) => /^\d{14}_[a-z0-9_]+\.sql$/.test(name))
    .sort()
    .map((name) => path.join(MIGRATIONS_DIR, name));
}

async function execFile(db: PGlite, file: string): Promise<void> {
  try {
    await db.exec(await readFile(file, 'utf8'));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${path.basename(file)} failed: ${reason}`, { cause: error });
  }
}

/** In-memory Postgres with the Supabase shim, every migration and (optionally) the seed applied. */
export async function createDatabase(options: { seed?: boolean } = {}): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { vector, pg_trgm } });
  await execFile(db, SHIM_PATH);
  for (const file of await migrationFiles()) {
    await execFile(db, file);
  }
  if (options.seed) await execFile(db, SEED_PATH);
  return db;
}
