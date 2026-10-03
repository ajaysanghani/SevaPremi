-- P3.1 Slices 3 + 5: member interests (locations / categories / SwaVikas).
--
-- Per ADR 007, widen user_follows.entity_type to add 'category',
-- 'swavikas_track', 'swavikas_module'. Superset of the ADR-006 list —
-- non-destructive (every existing row still satisfies it), so NOT VALID +
-- VALIDATE is safe with no backfill.
--
-- user_follows SELECT is owner-only (follower_id = auth.uid()), so other members
-- cannot read a profile's follows directly. profile_interests is a
-- SECURITY DEFINER view exposing ONLY the public-interest follow types for
-- display on the public profile — the private 'profile'/'stakeholder' follows
-- (who someone follows) stay invisible to others. Add/remove still goes through
-- the owner-only user_follows insert/delete policies.

-- ---------------------------------------------------------------------------
-- 1. Widen user_follows.entity_type (ADR 007)
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.user_follows'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%';
  if _n is not null then
    execute 'alter table public.user_follows drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.user_follows
  add constraint user_follows_entity_type_check
  check (entity_type in (
    'locality', 'tag', 'action_circle', 'local_circle', 'profile',
    'planning_region', 'stakeholder', 'mission',
    'category', 'swavikas_track', 'swavikas_module'
  )) not valid;
alter table public.user_follows validate constraint user_follows_entity_type_check;

-- ---------------------------------------------------------------------------
-- 2. profile_interests — public read of the display-safe interest follows
-- ---------------------------------------------------------------------------
create or replace view public.profile_interests as
  select
    follower_id,
    entity_type,
    entity_id,
    created_at
  from public.user_follows
  where entity_type in ('locality', 'category', 'swavikas_track', 'swavikas_module');

comment on view public.profile_interests is
  'P3.1: public-safe member interests (locality/category/swavikas follows) for display on profiles. SECURITY DEFINER so other members can read them; private follows (profile/stakeholder/etc.) are excluded. Names resolved by the app.';

grant select on public.profile_interests to anon, authenticated;
