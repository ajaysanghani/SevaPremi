-- =============================================================================
-- P2.9: stakeholders — CSV ecosystem-import extension
-- Branch: p2.x/stakeholders-cleanliness-seed
-- Apply to: SevaPremi-Test first (auto-on-merge), then SevaPremi-Live
--           (workflow_dispatch, gated on supabase-live Environment).
-- =============================================================================
-- Plan: .claude/plans/p2.9-stakeholders-cleanliness-seed.md
--
-- Goal:
--   Add ecosystem/classification columns the 139-row India SWM CSV needs,
--   widen the jurisdiction_scope enum to 11 values, and add a unique
--   constraint that makes the seed loader idempotent on
--   (name, jurisdiction_scope, jurisdiction_value).
--
-- Compatibility:
--   * locality_id stays nullable (already nullable in P1.5).
--   * The existing stakeholders_locality_scope_requires_locality CHECK
--     is preserved — scope='locality' still requires a locality_id; the
--     loader skips unresolvable locality-scoped rows to unresolved.csv.
--   * The 4 P1.5 rows with scope='ward' are migrated to 'ward_or_panchayat'
--     before the new CHECK constraint is added. No row uses 'pincode' yet,
--     but the migration also rewrites those defensively.
--   * Existing RLS policies are NOT modified. The seed loader uses the
--     service-role key, which bypasses RLS by design. Public SELECT
--     remains "verified=true OR creator OR admin/editorial".

-- ---------------------------------------------------------------------------
-- 1. Drop the old CHECK first
-- ---------------------------------------------------------------------------
-- Order matters: a CHECK constraint validates new row state on UPDATE, so
-- rewriting 'ward' → 'ward_or_panchayat' while the old (6-value) CHECK is
-- still attached would itself violate the constraint. Drop first, then
-- migrate values, then re-add the wider (11-value) CHECK at step 3.
alter table public.stakeholders
  drop constraint if exists stakeholders_jurisdiction_scope_check;

-- ---------------------------------------------------------------------------
-- 2. Migrate existing rows to the new scope vocabulary
-- ---------------------------------------------------------------------------
update public.stakeholders set jurisdiction_scope = 'ward_or_panchayat'
  where jurisdiction_scope = 'ward';
update public.stakeholders set jurisdiction_scope = 'locality'
  where jurisdiction_scope = 'pincode';

-- ---------------------------------------------------------------------------
-- 3. Add the new (wider) CHECK
-- ---------------------------------------------------------------------------
alter table public.stakeholders
  add constraint stakeholders_jurisdiction_scope_check
  check (jurisdiction_scope in (
    'household','street','locality','ward_or_panchayat','block',
    'city','district','state','national','multi_state','international'
  ));

-- ---------------------------------------------------------------------------
-- 3. Add the new ecosystem / classification columns
-- ---------------------------------------------------------------------------
alter table public.stakeholders
  add column if not exists category                  text,
  add column if not exists jurisdiction_value        text,
  add column if not exists mandate_summary           text,
  add column if not exists primary_lever             text,
  add column if not exists citizen_grievance_channel text,
  add column if not exists key_programs              text,
  add column if not exists last_verified_year        integer,
  add column if not exists notes                     text,
  add column if not exists state_code                text,
  add column if not exists city_slug                 text,
  add column if not exists source                    text;

-- Letter category from the CSV layer matrix. Nullable for legacy rows.
alter table public.stakeholders
  drop constraint if exists stakeholders_category_check;
alter table public.stakeholders
  add constraint stakeholders_category_check
  check (category is null or category in ('A','B','C','D','E','F','G','H','I','J'));

-- Six leverage modes derived from the CSV.
alter table public.stakeholders
  drop constraint if exists stakeholders_primary_lever_check;
alter table public.stakeholders
  add constraint stakeholders_primary_lever_check
  check (primary_lever is null or primary_lever in (
    'regulate','fund','implement','advocate','monitor','service_delivery'
  ));

-- last_verified_year sanity bound — anything older than 2000 is a typo.
alter table public.stakeholders
  drop constraint if exists stakeholders_last_verified_year_check;
alter table public.stakeholders
  add constraint stakeholders_last_verified_year_check
  check (last_verified_year is null or (last_verified_year between 2000 and 2100));

-- state_code is upper-case 2-letter when present.
alter table public.stakeholders
  drop constraint if exists stakeholders_state_code_check;
alter table public.stakeholders
  add constraint stakeholders_state_code_check
  check (state_code is null or state_code ~ '^[A-Z]{2}$');

-- ---------------------------------------------------------------------------
-- 4. Idempotency key for the seed loader
-- ---------------------------------------------------------------------------
-- The CSV does not carry a stable external_id; a row is uniquely identified
-- by the trio (name, jurisdiction_scope, jurisdiction_value). Adding this as
-- a UNIQUE constraint lets the loader use ON CONFLICT … DO NOTHING for
-- safe, idempotent re-runs.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'stakeholders_name_scope_value_key'
  ) then
    alter table public.stakeholders
      add constraint stakeholders_name_scope_value_key
      unique (name, jurisdiction_scope, jurisdiction_value);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Index for the CTA Engine's "find stakeholders for this scope" query
-- ---------------------------------------------------------------------------
create index if not exists stakeholders_scope_locality_idx
  on public.stakeholders (jurisdiction_scope, locality_id);

-- ---------------------------------------------------------------------------
-- 6. Index for filtering imports by source batch
-- ---------------------------------------------------------------------------
create index if not exists stakeholders_source_idx
  on public.stakeholders (source) where source is not null;
