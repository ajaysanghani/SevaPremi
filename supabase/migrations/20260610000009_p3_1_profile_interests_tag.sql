-- P3.1 Phase 3 (ADR 008): widen profile_interests view to include entity_type='tag'.
--
-- user_follows.entity_type already allows 'tag' (added in migration 000003 per ADR 007).
-- No existing UI wrote tag follows before this migration, so the widen is retro-safe.
--
-- Preserves the is_public privacy gate added in migration 000005: private profiles'
-- interests remain invisible to anon and other members.
--
-- VIEW-ONLY change — inside the DB v2 freeze.

create or replace view public.profile_interests as
  select
    uf.follower_id,
    uf.entity_type,
    uf.entity_id,
    uf.created_at
  from public.user_follows uf
  join public.profiles p on p.id = uf.follower_id
  where uf.entity_type in ('locality', 'category', 'swavikas_track', 'swavikas_module', 'tag')
    and (p.is_public = true or uf.follower_id = auth.uid());

comment on view public.profile_interests is
  'P3.1 Phase 3: public-safe member interests (locality/category/swavikas/tag follows) for display on profiles. SECURITY DEFINER so other members can read public profiles'' interests; private follows (profile/stakeholder/etc.) are excluded, and profiles with is_public=false expose nothing to anyone but their owner (ADR 008).';

-- create or replace view preserves existing grants; re-assert per the v2-grants rule.
grant select on public.profile_interests to anon, authenticated;
