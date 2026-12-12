import type { PGlite } from '@electric-sql/pglite';

/**
 * Generates TypeScript types for the `public` schema in the same shape as
 * `supabase gen types typescript`, by introspecting a migrated database. This lets us generate
 * types without Docker or a linked project; `pnpm --filter @mantra/db gen:types:remote` uses the
 * official generator once a project is linked.
 */

interface ColumnRow {
  table_name: string;
  column_name: string;
  type_name: string;
  type_category: string;
  elem_type_name: string | null;
  elem_type_category: string | null;
  is_nullable: boolean;
  has_default: boolean;
  identity: string;
  generated: string;
}

interface ForeignKeyRow {
  constraint_name: string;
  table_name: string;
  referenced_table: string;
  columns: string[];
  referenced_columns: string[];
  is_one_to_one: boolean;
}

interface EnumRow {
  enum_name: string;
  labels: string[];
}

const SCALAR_TYPES: Readonly<Record<string, string>> = {
  bool: 'boolean',
  int2: 'number',
  int4: 'number',
  int8: 'number',
  float4: 'number',
  float8: 'number',
  numeric: 'number',
  oid: 'number',
  text: 'string',
  varchar: 'string',
  bpchar: 'string',
  char: 'string',
  name: 'string',
  citext: 'string',
  uuid: 'string',
  date: 'string',
  time: 'string',
  timetz: 'string',
  timestamp: 'string',
  timestamptz: 'string',
  interval: 'string',
  tstzrange: 'string',
  tsrange: 'string',
  daterange: 'string',
  int4range: 'string',
  int8range: 'string',
  numrange: 'string',
  inet: 'string',
  cidr: 'string',
  bytea: 'string',
  tsvector: 'string',
  vector: 'string',
  json: 'Json',
  jsonb: 'Json',
};

function scalarType(typeName: string, category: string | null, context: string): string {
  if (category === 'E') return `Database["public"]["Enums"]["${typeName}"]`;
  const ts = SCALAR_TYPES[typeName];
  if (!ts)
    throw new Error(`typegen: no TypeScript mapping for Postgres type "${typeName}" (${context})`);
  return ts;
}

function columnType(column: ColumnRow): string {
  const context = `${column.table_name}.${column.column_name}`;
  if (column.type_category === 'A') {
    if (!column.elem_type_name) throw new Error(`typegen: unknown array element type (${context})`);
    return `${scalarType(column.elem_type_name, column.elem_type_category, context)}[]`;
  }
  return scalarType(column.type_name, column.type_category, context);
}

async function introspect(db: PGlite) {
  const unsupported = await db.query<{ kind: string; name: string }>(`
    select 'view' as kind, c.relname as name
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('v', 'm')
    union all
    select 'function', p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    left join pg_depend d on d.objid = p.oid and d.deptype = 'e'
    where n.nspname = 'public' and d.objid is null
      and p.prorettype <> 'pg_catalog.trigger'::regtype
  `);
  if (unsupported.rows.length > 0) {
    const list = unsupported.rows.map((r) => `${r.kind} ${r.name}`).join(', ');
    throw new Error(
      `typegen: views/functions in public are not supported yet (${list}). ` +
        'Keep helpers in the private schema, or extend scripts/typegen.ts.',
    );
  }

  const columns = await db.query<ColumnRow>(`
    select c.relname as table_name,
           a.attname as column_name,
           t.typname as type_name,
           t.typcategory as type_category,
           et.typname as elem_type_name,
           et.typcategory as elem_type_category,
           not a.attnotnull as is_nullable,
           a.atthasdef as has_default,
           a.attidentity::text as identity,
           a.attgenerated::text as generated
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_type t on t.oid = a.atttypid
    left join pg_type et on et.oid = t.typelem and t.typcategory = 'A'
    where n.nspname = 'public' and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped
    order by c.relname, a.attname
  `);

  const foreignKeys = await db.query<ForeignKeyRow>(`
    select con.conname as constraint_name,
           src.relname as table_name,
           tgt.relname as referenced_table,
           array(
             select att.attname::text
             from unnest(con.conkey) with ordinality k(attnum, ord)
             join pg_attribute att on att.attrelid = con.conrelid and att.attnum = k.attnum
             order by k.ord
           ) as columns,
           array(
             select att.attname::text
             from unnest(con.confkey) with ordinality k(attnum, ord)
             join pg_attribute att on att.attrelid = con.confrelid and att.attnum = k.attnum
             order by k.ord
           ) as referenced_columns,
           exists (
             select 1 from pg_index i
             where i.indrelid = con.conrelid and i.indisunique
               and (select array_agg(x order by x) from unnest(i.indkey::int2[]) x)
                 = (select array_agg(x order by x) from unnest(con.conkey) x)
           ) as is_one_to_one
    from pg_constraint con
    join pg_class src on src.oid = con.conrelid
    join pg_namespace sn on sn.oid = src.relnamespace
    join pg_class tgt on tgt.oid = con.confrelid
    join pg_namespace tn on tn.oid = tgt.relnamespace
    where con.contype = 'f' and sn.nspname = 'public' and tn.nspname = 'public'
    order by src.relname, con.conname
  `);

  const enums = await db.query<EnumRow>(`
    select t.typname as enum_name,
           array_agg(e.enumlabel::text order by e.enumsortorder) as labels
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
    group by t.typname
    order by t.typname
  `);

  return { columns: columns.rows, foreignKeys: foreignKeys.rows, enums: enums.rows };
}

const NEVER_BLOCK = (indent: string) => `{\n${indent}  [_ in never]: never\n${indent}}`;

export async function generateTypes(db: PGlite): Promise<string> {
  const { columns, foreignKeys, enums } = await introspect(db);

  const tables = new Map<string, ColumnRow[]>();
  for (const column of columns) {
    const list = tables.get(column.table_name) ?? [];
    list.push(column);
    tables.set(column.table_name, list);
  }

  const out: string[] = [];
  const line = (text: string) => out.push(text);

  line('// Generated by `pnpm db:types` from supabase/migrations via PGlite. Do not edit by hand.');
  line('// Same shape as `supabase gen types typescript --schema public`.');
  line('');
  line('export type Json =');
  line('  | string');
  line('  | number');
  line('  | boolean');
  line('  | null');
  line('  | { [key: string]: Json | undefined }');
  line('  | Json[]');
  line('');
  line('export type Database = {');
  line('  public: {');
  line('    Tables: {');

  for (const [table, tableColumns] of [...tables.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    line(`      ${table}: {`);

    line('        Row: {');
    for (const c of tableColumns) {
      line(`          ${c.column_name}: ${columnType(c)}${c.is_nullable ? ' | null' : ''}`);
    }
    line('        }');

    line('        Insert: {');
    for (const c of tableColumns) {
      if (c.identity === 'a' || c.generated === 's') {
        line(`          ${c.column_name}?: never`);
        continue;
      }
      const optional = c.is_nullable || c.has_default || c.identity === 'd';
      line(
        `          ${c.column_name}${optional ? '?' : ''}: ${columnType(c)}${c.is_nullable ? ' | null' : ''}`,
      );
    }
    line('        }');

    line('        Update: {');
    for (const c of tableColumns) {
      if (c.identity === 'a' || c.generated === 's') {
        line(`          ${c.column_name}?: never`);
        continue;
      }
      line(`          ${c.column_name}?: ${columnType(c)}${c.is_nullable ? ' | null' : ''}`);
    }
    line('        }');

    const relationships = foreignKeys.filter((fk) => fk.table_name === table);
    if (relationships.length === 0) {
      line('        Relationships: []');
    } else {
      line('        Relationships: [');
      for (const fk of relationships) {
        line('          {');
        line(`            foreignKeyName: "${fk.constraint_name}"`);
        line(`            columns: [${fk.columns.map((c) => `"${c}"`).join(', ')}]`);
        line(`            isOneToOne: ${fk.is_one_to_one}`);
        line(`            referencedRelation: "${fk.referenced_table}"`);
        line(
          `            referencedColumns: [${fk.referenced_columns.map((c) => `"${c}"`).join(', ')}]`,
        );
        line('          },');
      }
      line('        ]');
    }
    line('      }');
  }

  line('    }');
  line(`    Views: ${NEVER_BLOCK('    ')}`);
  line(`    Functions: ${NEVER_BLOCK('    ')}`);
  if (enums.length === 0) {
    line(`    Enums: ${NEVER_BLOCK('    ')}`);
  } else {
    line('    Enums: {');
    for (const e of enums) {
      line(`      ${e.enum_name}: ${e.labels.map((l) => `"${l}"`).join(' | ')}`);
    }
    line('    }');
  }
  line(`    CompositeTypes: ${NEVER_BLOCK('    ')}`);
  line('  }');
  line('}');
  line('');
  line('type PublicSchema = Database["public"]');
  line('');
  line(
    'export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]',
  );
  line('export type TablesInsert<T extends keyof PublicSchema["Tables"]> =');
  line('  PublicSchema["Tables"][T]["Insert"]');
  line('export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =');
  line('  PublicSchema["Tables"][T]["Update"]');
  line('export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]');
  line('');

  return out.join('\n');
}
