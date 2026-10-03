// One-off audit helper: dump which public tables/views lack anon/authenticated
// SELECT grants in the connected DB. Read-only.
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const sql = postgres(url, { prepare: false, max: 1 });

const rows = await sql`
  with rels as (
    select c.relname as name, c.relkind
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
  ),
  grants as (
    select table_name, grantee, string_agg(distinct privilege_type, ',') as privs
    from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated')
    group by table_name, grantee
  )
  select r.name, r.relkind,
    max(case when g.grantee = 'anon' then g.privs end) as anon_privs,
    max(case when g.grantee = 'authenticated' then g.privs end) as auth_privs
  from rels r
  left join grants g on g.table_name = r.name
  group by r.name, r.relkind
  order by r.name`;

let missing = 0;
for (const r of rows) {
  if (!r.anon_privs && !r.auth_privs) {
    missing++;
    console.log(`MISSING\t${r.relkind}\t${r.name}`);
  }
}
console.log(`-- ${rows.length} relations, ${missing} with no anon/authenticated grants`);
await sql.end();
