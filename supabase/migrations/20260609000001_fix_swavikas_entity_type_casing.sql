-- =============================================================================
-- Fixup: correct entity-type casing for SwaVikas (jeevanshala rebrand)
-- Migration 20260605000001 used 'SwaVikas_track'/'SwaVikas_module' (wrong case).
-- All entity type strings are snake_case lowercase — this corrects the 4
-- CHECK constraints and the auth_can_see() STABLE function.
-- No data rows exist for these forward-declared types, so NOT VALID + VALIDATE
-- is safe and fast.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. comments.commentable_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.comments'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%commentable_type%';
  if _n is not null then
    execute 'alter table public.comments drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.comments
  add constraint comments_commentable_type_check
  check (commentable_type in (
    'content', 'action_circle', 'local_circle', 'event',
    'sevashop_listing', 'swavikas_track', 'swavikas_module',
    'yatra', 'webinar', 'mission'
  )) not valid;
alter table public.comments validate constraint comments_commentable_type_check;

-- ---------------------------------------------------------------------------
-- 2. media.entity_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.media'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%in%';
  if _n is not null then
    execute 'alter table public.media drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.media
  add constraint media_entity_type_check
  check (entity_type in (
    'content', 'action_circle', 'local_circle', 'event',
    'sevashop_listing', 'compass_corpus_item', 'micro_grant',
    'yatra', 'swavikas_module', 'mission'
  )) not valid;
alter table public.media validate constraint media_entity_type_check;

-- ---------------------------------------------------------------------------
-- 3. entity_tags.entity_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.entity_tags'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%';
  if _n is not null then
    execute 'alter table public.entity_tags drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.entity_tags
  add constraint entity_tags_entity_type_check
  check (entity_type in (
    'content', 'action_circle', 'local_circle', 'event',
    'stakeholder', 'profile', 'sevashop_listing',
    'swavikas_track', 'swavikas_module', 'yatra',
    'webinar', 'kendra', 'compass_corpus_item', 'micro_grant', 'mission'
  )) not valid;
alter table public.entity_tags validate constraint entity_tags_entity_type_check;

-- ---------------------------------------------------------------------------
-- 4. auth_can_see() — replace STABLE SECURITY DEFINER function
-- ---------------------------------------------------------------------------
create or replace function public.auth_can_see(_entity_type text, _entity_id uuid)
returns boolean
language plpgsql
stable security definer
set search_path = public
as $$
declare
  _result boolean;
begin
  case _entity_type

    when 'content' then
      select
        moderation_state = 'visible'
        or (auth.uid() is not null and author_id = auth.uid())
        or (auth.uid() is not null and exists (
              select 1 from public.platform_roles pr
              where pr.user_id = auth.uid()
                and pr.role in ('super_admin','content_admin','moderator')
                and pr.revoked_at is null
           ))
      into _result
      from public.content
      where id = _entity_id;

    when 'action_circle' then
      select
        visibility = 'public'
        or (auth.uid() is not null and created_by = auth.uid())
        or (auth.uid() is not null and exists (
              select 1 from public.circle_members cm
              where cm.circle_id = _entity_id
                and cm.user_id = auth.uid()
                and cm.left_at is null
           ))
      into _result
      from public.action_circles
      where id = _entity_id;

    when 'local_circle' then
      select visibility = 'public'
      into _result
      from public.local_circles
      where id = _entity_id;

    when 'event' then
      select visibility = 'public'
      into _result
      from public.events
      where id = _entity_id;

    when 'stakeholder' then
      select true into _result
      from public.stakeholders
      where id = _entity_id;

    when 'profile' then
      select
        is_public = true
        or auth.uid() = id
      into _result
      from public.profiles
      where id = _entity_id;

    when 'mission' then
      select
        visibility = 'public'
        or (auth.uid() is not null and created_by = auth.uid())
      into _result
      from public.missions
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
  'Polymorphic visibility gate for cross-cutting attachment tables. '
  'STABLE SECURITY DEFINER — result cached per statement; bypasses recursive RLS. '
  'Canonical entity_type set frozen wide (decisions C6 + ADR 006 adds mission). '
  'Forward entity types default public; tighten each CASE arm when the table ships.';
