-- P3.1 Slice 1: members_directory read-view
--
-- The /members directory lists only members who are searchable
-- (user_preferences.privacy_searchable). Anon cannot read user_preferences
-- (owner-only RLS), so the searchable filter cannot run from the public client
-- against the base tables.
--
-- members_directory is a SECURITY DEFINER view (default Postgres view semantics:
-- it runs with the privileges of the view owner, bypassing RLS on
-- user_preferences). It is SAFE because it exposes only a strict SUBSET of the
-- columns that are ALREADY anon-readable on public.profiles, for members where
-- coalesce(privacy_searchable, true) is true (no preferences row == visible by
-- default, matching the column default). It exposes NO PII and never widens what
-- anon could already read from profiles — it only RESTRICTS rows.
--
-- No CHECK widen, no new table, no column — inside the DB v2 freeze.

create or replace view public.members_directory as
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.personas,
    p.default_persona,
    p.primary_locality_id,
    p.created_at
  from public.profiles p
  left join public.user_preferences up on up.profile_id = p.id
  where coalesce(up.privacy_searchable, true) = true;

comment on view public.members_directory is
  'P3.1 /members directory. SECURITY DEFINER (default view semantics) so the searchable filter can read user_preferences (owner-only RLS). Exposes only a subset of already anon-readable profiles columns for members where coalesce(privacy_searchable, true). No PII; restricts rows only.';

-- Public read access (per the v2-grants rule — anon + authenticated).
grant select on public.members_directory to anon, authenticated;
