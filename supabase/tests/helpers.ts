import type { PGlite, Transaction } from '@electric-sql/pglite';

export type Role = 'anon' | 'authenticated' | 'service_role';

export interface Session {
  role: Role;
  /** auth.uid() for authenticated sessions. */
  sub?: string;
}

/**
 * Runs `fn` as a Data API role with the given JWT claims, inside a transaction that is always
 * rolled back, so tests never leak state into each other.
 */
export async function asRole<T>(
  db: PGlite,
  session: Session,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  let result: T | undefined;
  let failure: unknown;
  let failed = false;
  await db
    .transaction(async (tx) => {
      const claims = JSON.stringify(
        session.sub ? { sub: session.sub, role: session.role } : { role: session.role },
      );
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
      await tx.exec(`set local role ${session.role}`);
      try {
        result = await fn(tx);
      } catch (error) {
        failure = error;
        failed = true;
      }
      await tx.rollback();
    })
    .catch((error: unknown) => {
      // PGlite surfaces the deliberate rollback as a rejection in some versions; ignore only that.
      if (!(error instanceof Error && /rollback/i.test(error.message))) throw error;
    });
  if (failed) throw failure;
  return result as T;
}

/** Creates an auth user as the platform would (fires the profile trigger) and returns its id. */
export async function createUser(db: PGlite, meta: Record<string, string> = {}): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into auth.users (raw_user_meta_data) values ($1::jsonb) returning id`,
    [JSON.stringify(meta)],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error('auth.users insert returned no id');
  return id;
}
