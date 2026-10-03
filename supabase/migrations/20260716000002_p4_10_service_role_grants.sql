-- =============================================================================
-- P4.10 follow-up — Restore service_role table privileges (v2 clean-slate gap)
--
-- Finding (16 Jul 2026, while shipping P4.10): the v2 clean-slate rebuild wiped
-- BOTH per-table grants AND the schema's default ACLs. The 20260526000001
-- hotfix restored anon/authenticated only — service_role was left with ZERO
-- table grants on all ~173 public tables (and no default privileges, so every
-- new table since ships service_role-blind too).
--
-- service_role has BYPASSRLS, so table privileges are its only gate. With none,
-- every TRUE service-role request (Authorization: Bearer <service key>) fails
-- 42501. Why this stayed invisible: apps/web createAdminClient() also forwards
-- the viewer's auth cookies, so for signed-in admins PostgREST derives the role
-- from the USER's JWT (authenticated + can_moderate RLS) and the service key is
-- effectively unused. The broken paths are the cookie-less ones:
--   • /api/razorpay/webhook (writes orders/splits/entitlements/webhook_events)
--     — likely the root cause of the deferred P0 "webhook silently fails"
--   • signed-out server flows (e.g. locality-digest unsubscribe)
--   • any direct service-key REST/script usage
--
-- Fix: restore the stock Supabase posture — service_role gets ALL on every
-- public relation + sequence, and default privileges so future postgres-created
-- objects inherit it. anon/authenticated stay explicit-per-migration (the v2
-- grants rule is unchanged for them). RLS policies are unaffected (service_role
-- bypasses RLS by design; this is the platform's intended trust model for the
-- server-only key).
--
-- The loop grants per-relation, restricted to relations OWNED by the migration
-- role (postgres) — PostGIS's supabase_admin-owned lookup relations
-- (spatial_ref_sys, geography_columns, geometry_columns) are skipped by the
-- owner filter instead of emitting 01007 warnings or failing the push.
-- Tests: packages/db/src/__tests__/service-role-grants-v2.test.ts
-- =============================================================================

begin;

do $$
declare
  r record;
  granted_count integer := 0;
begin
  -- Tables (incl. partitioned parents + partitions) AND views: PostgREST reads
  -- security_invoker views as the caller, so service_role needs SELECT on both
  -- the view and its underlying tables.
  for r in
    select c.relname, c.relkind
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_roles o on o.oid = c.relowner
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v', 'm')
      and o.rolname = current_user
  loop
    execute format('grant all on public.%I to service_role', r.relname);
    granted_count := granted_count + 1;
  end loop;

  -- Guard against a silent no-op: if the runner role stops owning the app
  -- tables (owner drift), fail the push loudly instead of "succeeding" with
  -- zero grants.
  if granted_count < 100 then
    raise exception
      'service_role grant loop covered only % relations as % — expected the full app schema (>=100). Owner drift?',
      granted_count, current_user;
  end if;
  raise notice 'service_role granted ALL on % public relations', granted_count;

  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_roles o on o.oid = c.relowner
    where n.nspname = 'public'
      and c.relkind = 'S'
      and o.rolname = current_user
  loop
    execute format('grant all on sequence public.%I to service_role', r.relname);
  end loop;
end $$;

-- Future objects created by postgres (all Drizzle/SQL migrations run as
-- postgres) automatically carry service_role privileges — closing the class of
-- bug where each new table ships service_role-blind.
alter default privileges for role postgres in schema public
  grant all on tables to service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to service_role;

commit;
