-- =============================================================================
-- P4 profile — profile_facets.facet_kind superset widen (ADR 018)
-- docs/adr/018-profile-facets-purpose-kind.md
--
-- Adds the 'purpose' content facet for the Purpose & Contribution Profile:
-- one row per member carrying the 8-section long-tail in `data` jsonb (Zod
-- .strict(), per-section visibility map, HR10 PII excluded). Superset of the
-- previous list — every existing row already satisfies the new CHECK, so the
-- VALIDATE scan passes without rewriting a row (one short transaction; the
-- table is small, so the lock window is negligible). No RLS change
-- (policies key on status / profile_id / can_moderate(), not facet_kind).
-- 'purpose' is a content facet, not a role facet — no persona mapping.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

alter table public.profile_facets
  drop constraint if exists profile_facets_facet_kind_check;

alter table public.profile_facets
  add constraint profile_facets_facet_kind_check
  check (facet_kind in ('expert', 'innovator', 'purpose')) not valid;

alter table public.profile_facets
  validate constraint profile_facets_facet_kind_check;

commit;
