-- =============================================================================
-- P4 profile — profile_places.kind superset widen (ADR 017)
-- docs/adr/017-profile-places-kind-widen.md
--
-- Adds three aspirational place kinds for the Purpose & Contribution Profile:
-- want_to_transform / aspire_to_visit / volunteer_target. Superset of the
-- previous list — every existing row already satisfies the new CHECK, so
-- NOT VALID + VALIDATE takes no long lock and rewrites nothing. No RLS change
-- (policies key on profile_id / is_public); profile_places_safe untouched.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

alter table public.profile_places
  drop constraint if exists profile_places_kind_check;

alter table public.profile_places
  add constraint profile_places_kind_check
  check (kind in (
    'home', 'work', 'native', 'vacation', 'other',
    'want_to_transform', 'aspire_to_visit', 'volunteer_target'
  )) not valid;

alter table public.profile_places
  validate constraint profile_places_kind_check;

commit;
