// Audit helper (12 Jun 2026): for every public relation with no
// anon/authenticated privileges, derive the GRANT statements implied by its
// RLS policies. Read-only; prints proposed SQL with policy evidence.
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const sql = postgres(url, { prepare: false, max: 1 });

const SYSTEM = new Set(['spatial_ref_sys', 'geography_columns', 'geometry_columns']);

const rels = await sql`
  select c.relname as name, c.relkind
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
    and not has_table_privilege('anon', c.oid, 'SELECT')
    and not has_table_privilege('authenticated', c.oid, 'SELECT')
    and not has_table_privilege('authenticated', c.oid, 'INSERT')
    and not has_table_privilege('authenticated', c.oid, 'UPDATE')
    and not has_table_privilege('authenticated', c.oid, 'DELETE')
  order by c.relname`;

const pols = await sql`
  select tablename, policyname, cmd, roles, qual, with_check
  from pg_policies where schemaname = 'public' order by tablename, policyname`;

const polsByTable = new Map<string, typeof pols>();
for (const p of pols) {
  if (!polsByTable.has(p.tablename)) polsByTable.set(p.tablename, [] as never);
  (polsByTable.get(p.tablename) as unknown[]).push(p);
}

for (const r of rels) {
  if (SYSTEM.has(r.name)) continue;
  if (/_\d{4}_\d{2}$/.test(r.name)) continue; // partition children: access goes through parent
  const tablePols = (polsByTable.get(r.name) ?? []) as {
    policyname: string;
    cmd: string;
    roles: string[];
    qual: string | null;
    with_check: string | null;
  }[];

  const grants = new Map<string, Set<string>>(); // priv -> roles
  const add = (priv: string, role: string) => {
    if (!grants.has(priv)) grants.set(priv, new Set());
    grants.get(priv)!.add(role);
  };

  for (const p of tablePols) {
    const roles = p.roles.map(String);
    const isPublic = roles.includes('public');
    const cmds = p.cmd === 'ALL' ? ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] : [p.cmd];
    for (const cmd of cmds) {
      if (cmd === 'SELECT') {
        if (isPublic || roles.includes('anon')) {
          add('select', 'anon');
          add('select', 'authenticated');
        } else if (roles.includes('authenticated')) add('select', 'authenticated');
      } else {
        if (isPublic || roles.includes('authenticated')) add(cmd.toLowerCase(), 'authenticated');
        if (roles.includes('anon')) add(cmd.toLowerCase(), 'anon');
      }
    }
  }

  console.log(`-- ${r.name} (${r.relkind})`);
  for (const p of tablePols) {
    const qual = (p.qual ?? p.with_check ?? '').replace(/\s+/g, ' ').slice(0, 110);
    console.log(`--   ${p.cmd} [${p.roles.join(',')}] ${p.policyname}: ${qual}`);
  }
  if (tablePols.length === 0 && r.relkind !== 'v')
    console.log('--   (NO POLICIES — service-role only? verify)');
  for (const [priv, roles] of grants) {
    console.log(`grant ${priv} on public.${r.name} to ${[...roles].sort().join(', ')};`);
  }
  if (grants.size === 0 && r.relkind !== 'v')
    console.log(`--   => NO GRANTS DERIVED (service-role only)`);
  console.log('');
}
await sql.end();
