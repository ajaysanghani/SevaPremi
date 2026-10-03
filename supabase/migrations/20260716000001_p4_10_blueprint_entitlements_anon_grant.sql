-- =============================================================================
-- P4.10 — Fix: anon reads of blueprint_sections fail with 42501
--
-- The Slice-3 blueprint_sections SELECT policy (20260622000003) references
-- public.blueprint_entitlements in its premium-unlock branch, but that table was
-- granted only to `authenticated` ("no anon access"). Policy expressions are
-- permission-checked against every relation they reference, so ANY anon SELECT
-- on blueprint_sections — including plain free sections — errors with
-- `permission denied for table blueprint_entitlements` and signed-out visitors
-- silently see zero sections (supabase-js swallows the error into data:null).
--
-- Fix: table-level SELECT grant to anon. Row access is still governed by the
-- buyer-only RLS policy (buyer_id = auth.uid()), which matches nothing for anon,
-- so anon can never read an entitlement row — the grant only lets the policy
-- planner evaluate the EXISTS branch. Negative test: E6 in
-- packages/db/src/__tests__/rls-blueprint-entitlements-v2.test.ts (plus E4,
-- which could never pass without this grant).
--
-- No schema change (grant only) — v2 freeze untouched.
-- =============================================================================

begin;

grant select on public.blueprint_entitlements to anon;

commit;
