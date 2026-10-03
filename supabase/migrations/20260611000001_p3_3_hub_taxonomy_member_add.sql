-- =============================================================================
-- P3.3 · Hub groundwork (1/5) · Member-added taxonomy (ADR 009 · D2)
--
-- Members propose tags / categories / localities that go LIVE immediately;
-- editors review after (the /admin/taxonomy queue filters source='member').
-- Adds created_by + source to the three taxonomy tables and ADDITIVE
-- authenticated INSERT policies alongside the existing editorial/moderator ones.
--
-- All changes additive (column with safe default; new policies; grants) — no
-- backfill, no data rewrite. Freeze waiver: ADR 009.
-- HR1 (RLS-first) holds. TEST first; Live via GitHub Actions workflow_dispatch.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. categories — created_by + source; member sub-category INSERT
-- ---------------------------------------------------------------------------
alter table public.categories
  add column if not exists created_by uuid references auth.users (id),
  add column if not exists source text not null default 'editorial'
    check (source in ('editorial', 'member'));

-- Members may add a SUB-category only (parent_id required; no member top-levels).
-- Existing "categories_insert" (can_moderate) stays — moderators keep wider rights.
create policy "categories_insert_member" on public.categories
  for insert with check (
    auth.uid() is not null
    and created_by = auth.uid()
    and source = 'member'
    and parent_id is not null
  );

-- ---------------------------------------------------------------------------
-- 2. localities — created_by + source; member emergent-leaf INSERT
-- ---------------------------------------------------------------------------
alter table public.localities
  add column if not exists created_by uuid references auth.users (id),
  add column if not exists source text not null default 'editorial'
    check (source in ('editorial', 'member'));

-- Members may add an emergent leaf site under a real parent. is_emergent_site
-- (existing flag) must be true; the layer floor stops members minting
-- states/countries. Existing "localities_insert" (is_editorial) stays.
create policy "localities_insert_member" on public.localities
  for insert with check (
    auth.uid() is not null
    and created_by = auth.uid()
    and source = 'member'
    and parent_id is not null
    and is_emergent_site = true
    and layer in ('neighbourhood', 'locality', 'area_cluster')
  );

-- ---------------------------------------------------------------------------
-- 3. tags — created_by + source; replace permissive INSERT with member+moderator
-- ---------------------------------------------------------------------------
alter table public.tags
  add column if not exists created_by uuid references auth.users (id),
  add column if not exists source text not null default 'editorial'
    check (source in ('editorial', 'member'));

-- The old "tags_insert" allowed any authenticated user to insert any status.
-- Replace it (metadata-only DROP IF EXISTS — non-destructive) with a member
-- policy (live immediately as source='member', status='approved') and a
-- moderator policy (any values). The editor queue filters source='member'.
drop policy if exists "tags_insert" on public.tags;

create policy "tags_insert_member" on public.tags
  for insert with check (
    auth.uid() is not null
    and created_by = auth.uid()
    and source = 'member'
    and status = 'approved'
  );

create policy "tags_insert_moderator" on public.tags
  for insert with check (public.can_moderate());

-- ---------------------------------------------------------------------------
-- 4. Grants (v2-grants rule — no blanket default-privileges grant in this repo)
--    Member INSERT fails at the grant layer without these, regardless of RLS.
-- ---------------------------------------------------------------------------
grant select         on public.categories to anon, authenticated;
grant insert         on public.categories to authenticated;
grant select         on public.tags       to anon, authenticated;
grant insert         on public.tags       to authenticated;
grant select, insert on public.localities to authenticated;
grant select         on public.localities to anon;

-- ---------------------------------------------------------------------------
-- 5. D7 verification (no-op): entity_tags.entity_type CHECK already includes
--    'local_circle' (cluster-6 create + casing fix 20260609000001). Confirmed —
--    nothing to add here; recorded so the ADR 009 D7 item is auditable.
-- ---------------------------------------------------------------------------
