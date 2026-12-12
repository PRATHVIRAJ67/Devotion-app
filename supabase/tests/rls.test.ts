import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDatabase } from '../scripts/pglite';
import { asRole, createUser } from './helpers';

let db: PGlite;
let alice: string;
let bob: string;
let carol: string;
let publishedMantraId: string;
let draftMantraId: string;

const RLS_ERROR = /row-level security/;
/** The role has no table privilege at all (000800 grants), so RLS is never even consulted. */
const NO_PRIVILEGE = /permission denied for table/;
const PERMISSION_ERROR = /permission denied/;

beforeAll(async () => {
  db = await createDatabase({ seed: true });
  alice = await createUser(db, { full_name: 'Alice' });
  bob = await createUser(db, { display_name: 'Bob' });
  carol = await createUser(db);

  const published = await db.query<{ id: string }>(`
    insert into public.mantras (slug, title_i18n, deity_key, category, youtube_video_id, published)
    values ('hanuman-chalisa', '{"en":"Hanuman Chalisa"}', 'hanuman', 'chalisa', 'AAAAAAAAAAA', true)
    returning id`);
  const draft = await db.query<{ id: string }>(`
    insert into public.mantras (slug, title_i18n, category)
    values ('unverified-draft', '{"en":"Draft"}', 'stotra')
    returning id`);
  publishedMantraId = published.rows[0]!.id;
  draftMantraId = draft.rows[0]!.id;
  await db.query(
    `insert into public.mantra_lines (mantra_id, idx, text_sa) values ($1, 0, 'श्रीगुरु'), ($2, 0, 'draft')`,
    [publishedMantraId, draftMantraId],
  );
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('schema guarantees', () => {
  it('enables RLS on every public table', async () => {
    const { rows } = await db.query<{ relname: string }>(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(rows).toEqual([]);
  });

  it('gives every public table at least one policy', async () => {
    const { rows } = await db.query<{ relname: string }>(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)`);
    expect(rows).toEqual([]);
  });

  it('exposes no functions in the public schema', async () => {
    const { rows } = await db.query(`
      select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      left join pg_depend d on d.objid = p.oid and d.deptype = 'e'
      where n.nspname = 'public' and d.objid is null`);
    expect(rows).toEqual([]);
  });

  it('seeds deities and the weekday mapping', async () => {
    const { rows } = await db.query<{ weekday: number; deities: string[] }>(`
      select weekday, array_agg(deity_key order by sort) as deities
      from public.deity_of_day group by weekday order by weekday`);
    expect(rows.map((r) => r.deities)).toEqual([
      ['surya'],
      ['shiva'],
      ['hanuman', 'devi', 'subrahmanya'],
      ['ganesha', 'vithala'],
      ['guru', 'vishnu', 'dattatreya'],
      ['lakshmi', 'devi'],
      ['shani', 'hanuman', 'venkateshwara'],
    ]);
  });

  it('refuses to publish a YouTube mantra without a video id', async () => {
    await expect(
      db.query(`insert into public.mantras (slug, title_i18n, category, published)
                values ('no-video', '{"en":"x"}', 'mantra', true)`),
    ).rejects.toThrow(/mantras_published_has_media/);
  });

  it('requires English in i18n columns', async () => {
    await expect(
      db.query(
        `insert into public.deities (key, name_i18n) values ('test_deity', '{"hi":"परीक्षा"}')`,
      ),
    ).rejects.toThrow(/check constraint/);
  });
});

describe('profiles', () => {
  it('are created on sign-up with a display name from auth metadata', async () => {
    const { rows } = await db.query<{ id: string; display_name: string | null }>(
      `select id, display_name from public.profiles where id = any($1::uuid[]) order by display_name`,
      [[alice, bob, carol]],
    );
    expect(rows.map((r) => r.display_name)).toEqual(['Alice', 'Bob', null]);
  });

  it('are visible only to their owner', async () => {
    const rows = await asRole(
      db,
      { role: 'authenticated', sub: alice },
      async (tx) => (await tx.query<{ id: string }>('select id from public.profiles')).rows,
    );
    expect(rows).toEqual([{ id: alice }]);

    await expect(
      asRole(db, { role: 'anon' }, (tx) => tx.query('select id from public.profiles')),
    ).rejects.toThrow(NO_PRIVILEGE);
  });

  it('let users edit their settings but not is_pro', async () => {
    const updated = await asRole(db, { role: 'authenticated', sub: alice }, async (tx) => {
      await tx.query(
        `update public.profiles set tradition = 'amanta', language = 'kn' where id = $1`,
        [alice],
      );
      return (await tx.query<{ tradition: string }>('select tradition from public.profiles')).rows;
    });
    expect(updated).toEqual([{ tradition: 'amanta' }]);

    await expect(
      asRole(db, { role: 'authenticated', sub: alice }, (tx) =>
        tx.query(`update public.profiles set is_pro = true where id = $1`, [alice]),
      ),
    ).rejects.toThrow(PERMISSION_ERROR);
  });

  it('cannot be changed for another user', async () => {
    const changed = await asRole(
      db,
      { role: 'authenticated', sub: alice },
      async (tx) =>
        (await tx.query(`update public.profiles set display_name = 'hacked' where id = $1`, [bob]))
          .affectedRows,
    );
    expect(changed).toBe(0);
  });
});

describe('content', () => {
  it('shows only published mantras and their lines to everyone', async () => {
    for (const session of [
      { role: 'anon' as const },
      { role: 'authenticated' as const, sub: bob },
    ]) {
      const result = await asRole(db, session, async (tx) => ({
        mantras: (await tx.query<{ slug: string }>('select slug from public.mantras')).rows,
        lines: (await tx.query<{ mantra_id: string }>('select mantra_id from public.mantra_lines'))
          .rows,
        deities: (await tx.query('select key from public.deities')).rows.length,
      }));
      expect(result.mantras).toEqual([{ slug: 'hanuman-chalisa' }]);
      expect(result.lines).toEqual([{ mantra_id: publishedMantraId }]);
      expect(result.deities).toBe(13);
    }
  });

  it('cannot be written by app users', async () => {
    await expect(
      asRole(db, { role: 'authenticated', sub: alice }, (tx) =>
        tx.query(`insert into public.deities (key, name_i18n) values ('x', '{"en":"x"}')`),
      ),
    ).rejects.toThrow(NO_PRIVILEGE);

    await expect(
      asRole(db, { role: 'authenticated', sub: alice }, (tx) =>
        tx.query(`update public.mantras set published = false`),
      ),
    ).rejects.toThrow(NO_PRIVILEGE);

    await expect(
      asRole(db, { role: 'anon' }, (tx) => tx.query(`delete from public.deities`)),
    ).rejects.toThrow(NO_PRIVILEGE);
  });

  it('can be written by the service role (Workers)', async () => {
    const inserted = await asRole(
      db,
      { role: 'service_role' },
      async (tx) =>
        (
          await tx.query(`insert into public.cities (name, country, lat, lon, timezone, slug)
                       values ('Mangaluru', 'IN', 12.9141, 74.856, 'Asia/Kolkata', 'mangaluru')`)
        ).affectedRows,
    );
    expect(inserted).toBe(1);
  });

  it("accepts error reports only in the reporter's own name", async () => {
    const own = await asRole(db, { role: 'authenticated', sub: bob }, async (tx) => {
      await tx.query(
        `insert into public.content_reports (mantra_id, kind, message) values ($1, 'lyrics', 'typo in line 3')`,
        [publishedMantraId],
      );
      return (await tx.query<{ user_id: string }>('select user_id from public.content_reports'))
        .rows;
    });
    expect(own).toEqual([{ user_id: bob }]);

    await expect(
      asRole(db, { role: 'authenticated', sub: bob }, (tx) =>
        tx.query(
          `insert into public.content_reports (user_id, mantra_id, kind, message) values ($1, $2, 'lyrics', 'x')`,
          [alice, publishedMantraId],
        ),
      ),
    ).rejects.toThrow(RLS_ERROR);
  });
});

describe('habits', () => {
  it('keep japa sessions private to their owner', async () => {
    await db.query(
      `insert into public.japa_sessions (user_id, count, malas, started_at) values ($1, 108, 1, now())`,
      [alice],
    );
    const seenByBob = await asRole(
      db,
      { role: 'authenticated', sub: bob },
      async (tx) => (await tx.query('select id from public.japa_sessions')).rows,
    );
    expect(seenByBob).toEqual([]);

    const seenByAlice = await asRole(
      db,
      { role: 'authenticated', sub: alice },
      async (tx) =>
        (await tx.query<{ count: number }>('select count from public.japa_sessions')).rows,
    );
    expect(seenByAlice).toEqual([{ count: 108 }]);

    await expect(
      asRole(db, { role: 'authenticated', sub: bob }, (tx) =>
        tx.query(
          `insert into public.japa_sessions (user_id, count, started_at) values ($1, 1, now())`,
          [alice],
        ),
      ),
    ).rejects.toThrow(RLS_ERROR);
  });

  it("block logging against someone else's sankalpa", async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.sankalpas (user_id, title, target_days) values ($1, '40-day Hanuman Chalisa', 40) returning id`,
      [alice],
    );
    const sankalpaId = rows[0]!.id;

    await expect(
      asRole(db, { role: 'authenticated', sub: bob }, (tx) =>
        tx.query(
          `insert into public.sankalpa_logs (sankalpa_id, date, count) values ($1, current_date, 1)`,
          [sankalpaId],
        ),
      ),
    ).rejects.toThrow(RLS_ERROR);

    const logged = await asRole(
      db,
      { role: 'authenticated', sub: alice },
      async (tx) =>
        (
          await tx.query(
            `insert into public.sankalpa_logs (sankalpa_id, date, count) values ($1, current_date, 1)`,
            [sankalpaId],
          )
        ).affectedRows,
    );
    expect(logged).toBe(1);
  });
});

describe('circles', () => {
  it('are visible to members only and managed by the owner', async () => {
    const circleId = await asRole(db, { role: 'authenticated', sub: alice }, async (tx) => {
      const created = await tx.query<{ id: string }>(
        `insert into public.circles (name) values ('Family circle') returning id`,
      );
      const id = created.rows[0]!.id;
      await tx.query(`insert into public.circle_members (circle_id, user_id) values ($1, $2)`, [
        id,
        bob,
      ]);
      return id;
    });
    expect(circleId).toBeTruthy();

    // Re-create committed state for cross-user checks (asRole always rolls back).
    const { rows } = await db.query<{ id: string }>(
      `insert into public.circles (name, owner_id) values ('Family circle', $1) returning id`,
      [alice],
    );
    const id = rows[0]!.id;
    await db.query(`insert into public.circle_members (circle_id, user_id) values ($1, $2)`, [
      id,
      bob,
    ]);

    const ownerMembership = await db.query<{ role: string }>(
      `select role from public.circle_members where circle_id = $1 and user_id = $2`,
      [id, alice],
    );
    expect(ownerMembership.rows).toEqual([{ role: 'owner' }]);

    const bobView = await asRole(db, { role: 'authenticated', sub: bob }, async (tx) => ({
      circles: (await tx.query('select id from public.circles')).rows.length,
      members: (await tx.query('select user_id from public.circle_members')).rows.length,
    }));
    expect(bobView).toEqual({ circles: 1, members: 2 });

    const carolView = await asRole(db, { role: 'authenticated', sub: carol }, async (tx) => ({
      circles: (await tx.query('select id from public.circles')).rows.length,
      members: (await tx.query('select user_id from public.circle_members')).rows.length,
    }));
    expect(carolView).toEqual({ circles: 0, members: 0 });

    await expect(
      asRole(db, { role: 'authenticated', sub: bob }, (tx) =>
        tx.query(`insert into public.circle_members (circle_id, user_id) values ($1, $2)`, [
          id,
          carol,
        ]),
      ),
    ).rejects.toThrow(RLS_ERROR);

    const left = await asRole(
      db,
      { role: 'authenticated', sub: bob },
      async (tx) =>
        (
          await tx.query(
            `delete from public.circle_members where circle_id = $1 and user_id = $2`,
            [id, bob],
          )
        ).affectedRows,
    );
    expect(left).toBe(1);
  });
});

describe('storage', () => {
  it("keeps Kuladevata photos inside the user's own folder", async () => {
    const uploaded = await asRole(
      db,
      { role: 'authenticated', sub: alice },
      async (tx) =>
        (
          await tx.query(
            `insert into storage.objects (bucket_id, name) values ('kuladevata', $1)`,
            [`${alice}/altar.jpg`],
          )
        ).affectedRows,
    );
    expect(uploaded).toBe(1);

    await expect(
      asRole(db, { role: 'authenticated', sub: alice }, (tx) =>
        tx.query(`insert into storage.objects (bucket_id, name) values ('kuladevata', $1)`, [
          `${bob}/altar.jpg`,
        ]),
      ),
    ).rejects.toThrow(RLS_ERROR);

    await db.query(
      `insert into storage.objects (bucket_id, name, owner) values ('kuladevata', $1, $2)`,
      [`${alice}/altar.jpg`, alice],
    );
    const bobSees = await asRole(
      db,
      { role: 'authenticated', sub: bob },
      async (tx) =>
        (await tx.query(`select name from storage.objects where bucket_id = 'kuladevata'`)).rows,
    );
    expect(bobSees).toEqual([]);
  });

  it('creates the private and public buckets', async () => {
    const { rows } = await db.query<{ id: string; public: boolean }>(
      'select id, public from storage.buckets order by id',
    );
    expect(rows).toEqual([
      { id: 'card-templates', public: true },
      { id: 'kuladevata', public: false },
    ]);
  });
});
