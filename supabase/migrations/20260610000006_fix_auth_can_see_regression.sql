-- 10 Jun 2026 IST
--
-- Fix: 20260609000001 (swavikas casing fixup) redefined auth_can_see from an
-- OLD copy of the function body, regressing the ADR-006 version shipped in
-- 20260605000001:
--
--   * 'action_circle' arm referenced public.circle_members (no such relation —
--     the real table is action_circle_members keyed by profile_id), so every
--     comment/reaction policy check on an action circle raised 42P01 at runtime
--     on both Test and Live since 09 Jun 2026.
--   * 'mission' arm used created_by only (ADR-006 uses owner_profile_id +
--     status/deleted_at gating).
--   * can_moderate() arms and the content deleted_at check were dropped.
--
-- This restores the 20260605000001 body verbatim. The swavikas forward types
-- the fixup cared about ('swavikas_track'/'swavikas_module') are already in
-- this body, so nothing from the casing fix is lost.
--
-- can_moderate() is deliberately RESTORED on the content / action_circle /
-- mission / event / stakeholder arms — it matches those tables' own RLS select
-- policies (C5/C8/ADR-006), so the attachment gate never shows less than the
-- entity itself. The 'profile' arm never had it (private profiles stay private
-- even from moderators through this gate) and still doesn't.
--
-- Regression test: supabase/tests/auth_can_see_regression_test.sql exercises
-- every CASE arm (plpgsql defers name resolution, so only calling each arm
-- catches a bad table/column reference).

create or replace function public.auth_can_see(
  _entity_type text,
  _entity_id   uuid
)
returns boolean
language plpgsql
stable security definer set search_path = public
as $$
declare
  _result boolean := false;
begin
  case _entity_type

    when 'content' then
      select
        (visibility = 'public' and moderation_state = 'visible' and deleted_at is null)
        or auth.uid() = author_id
        or public.can_moderate()
      into _result
      from public.content
      where id = _entity_id;

    when 'action_circle' then
      select
        visibility = 'public'
        or exists (
          select 1 from public.action_circle_members
          where circle_id = _entity_id and profile_id = auth.uid()
        )
        or public.can_moderate()
      into _result
      from public.action_circles
      where id = _entity_id;

    when 'mission' then
      select
        (status != 'draft' and deleted_at is null and visibility = 'public')
        or owner_profile_id = auth.uid()
        or public.can_moderate()
      into _result
      from public.missions
      where id = _entity_id;

    when 'local_circle' then
      select exists (select 1 from public.local_circles where id = _entity_id)
      into _result;

    when 'event' then
      select
        visibility = 'public'
        or auth.uid() = host_id
        or public.can_moderate()
      into _result
      from public.events
      where id = _entity_id;

    when 'stakeholder' then
      select
        verified = true
        or auth.uid() = created_by
        or public.can_moderate()
      into _result
      from public.stakeholders
      where id = _entity_id;

    when 'profile' then
      select
        is_public = true
        or auth.uid() = id
      into _result
      from public.profiles
      where id = _entity_id;

    -- Forward entity types: public by default (tighten when table ships).
    when 'sevashop_listing',
         'swavikas_track',
         'swavikas_module',
         'yatra',
         'webinar',
         'kendra',
         'compass_corpus_item',
         'micro_grant' then
      _result := true;

    else
      _result := false;

  end case;

  return coalesce(_result, false);
end;
$$;

comment on function public.auth_can_see(text, uuid) is
  'Polymorphic visibility gate used by comments/reactions/flags RLS. ADR-006 body (restored after the 20260609000001 regression): action_circle resolves via action_circle_members.profile_id; mission via owner_profile_id + status gating; moderators see everything moderatable.';
