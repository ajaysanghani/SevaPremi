-- P3.1 Slice 2b: editorial / super_admin may edit any profile.
--
-- is_editorial() already covers the editorial service account + super_admin +
-- content_admin (see C0). The owner-only UPDATE policies stay; these ADD an
-- editorial path (RLS policies for the same command are OR-ed). The app layer
-- (edit actions) writes an audit_log row whenever a non-owner editor saves.
--
-- Also tightens members_directory: a profile whose owner set is_public=false is
-- fully private and must not appear in the public directory, regardless of
-- privacy_searchable.
--
-- No new table, no column — inside the DB v2 freeze.

-- ---------------------------------------------------------------------------
-- 1. profiles — editorial UPDATE
-- ---------------------------------------------------------------------------
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_editorial())
  with check (public.is_editorial());

-- ---------------------------------------------------------------------------
-- 2. profiles_i18n — editorial SELECT (read existing bio/tagline on any profile,
--    incl. private ones, so an admin edit never silently blanks it) + INSERT + UPDATE
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_i18n_select" on public.profiles_i18n;
create policy "profiles_i18n_select" on public.profiles_i18n
  for select using (
    public.is_editorial()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and (p.is_public = true or p.id = auth.uid())
    )
  );

create policy profiles_i18n_insert_admin on public.profiles_i18n
  for insert to authenticated
  with check (public.is_editorial());

create policy profiles_i18n_update_admin on public.profiles_i18n
  for update to authenticated
  using (public.is_editorial())
  with check (public.is_editorial());

-- ---------------------------------------------------------------------------
-- 3. profile_places — editorial INSERT / UPDATE / DELETE (read already allowed)
-- ---------------------------------------------------------------------------
create policy profile_places_insert_admin on public.profile_places
  for insert to authenticated
  with check (public.is_editorial());

create policy profile_places_update_admin on public.profile_places
  for update to authenticated
  using (public.is_editorial())
  with check (public.is_editorial());

create policy profile_places_delete_admin on public.profile_places
  for delete to authenticated
  using (public.is_editorial());

-- ---------------------------------------------------------------------------
-- 4. members_directory — also require is_public (a private profile is unlisted)
-- ---------------------------------------------------------------------------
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
  where coalesce(up.privacy_searchable, true) = true
    and p.is_public = true;

-- create or replace view preserves grants, but re-assert per the v2-grants rule.
grant select on public.members_directory to anon, authenticated;
