-- P3.1 fix: profile_interests must honour profiles.is_public.
--
-- The view is SECURITY DEFINER (bypasses the owner-only user_follows RLS) so
-- members' display-safe interests can render on public profiles. But it had no
-- privacy filter: a profile with is_public = false is unlisted in
-- members_directory and walled at /u/<username>, yet its interests stayed
-- readable by anyone straight through this view.
--
-- Filter: rows are visible when the profile is public OR the caller is the
-- owner (auth.uid() works inside a definer view — it reads the request JWT).
-- The profile page reads this view with the signed-in client so a private
-- owner still sees their own interests.
--
-- View-only change — inside the DB v2 freeze.

create or replace view public.profile_interests as
  select
    uf.follower_id,
    uf.entity_type,
    uf.entity_id,
    uf.created_at
  from public.user_follows uf
  join public.profiles p on p.id = uf.follower_id
  where uf.entity_type in ('locality', 'category', 'swavikas_track', 'swavikas_module')
    and (p.is_public = true or uf.follower_id = auth.uid());

comment on view public.profile_interests is
  'P3.1: public-safe member interests (locality/category/swavikas follows) for display on profiles. SECURITY DEFINER so other members can read them; private follows (profile/stakeholder/etc.) are excluded, and profiles with is_public=false expose nothing to anyone but their owner.';

-- create or replace view preserves grants, but re-assert per the v2-grants rule.
grant select on public.profile_interests to anon, authenticated;
