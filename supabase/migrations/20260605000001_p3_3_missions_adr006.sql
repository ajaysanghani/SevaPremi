-- =============================================================================
-- P3.3 · Missions (C8) + ADR-006 polymorphic CHECK widenings
-- Creates: missions, mission_solution_templates
-- Widens:  8 IN-list CHECK constraints to include 'mission'
--          (embeddings.entity_type uses char_length check — already permits 'mission')
-- Updates: auth_can_see() with a 'mission' visibility arm
-- Freeze waiver: ADR 006 (docs/adr/006-missions-first-class-entity.md)
--               approved 05 Jun 2026 by Ajay (founder)
-- HR1 (RLS-first) + v2-grants rule hold.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- missions — dedicated C8 table, peer of action_circles
-- ---------------------------------------------------------------------------
create table if not exists public.missions (
  id                           uuid        primary key default gen_random_uuid(),
  slug                         text        not null unique,
  name                         text        not null,
  description_md               text,
  goal_md                      text,
  owner_profile_id             uuid,       -- accountable changeleader; app-validated (no DB FK)
  locality_id                  uuid,       -- FK→localities (deepest known layer); app-validated
  category_id                  uuid,       -- FK→categories (master-category anchor); app-validated
  scope_layer                  text
                               check (scope_layer in (
                                 'district', 'state', 'macro_region', 'national'
                               )),
  initiator_kind               text
                               check (initiator_kind in (
                                 'govt_body', 'ngo', 'individual', 'corporate', 'school', 'other'
                               )),
  cover_bucket                 text,
  cover_key                    text,
  cover_visibility             text
                               check (cover_visibility in ('public', 'private', 'pii')),
  status                       text        not null default 'draft'
                               check (status in (
                                 'draft', 'active', 'stalled', 'completed', 'archived'
                               )),
  current_stage                text,
  stage_entered_at             timestamptz,
  visibility                   text        not null default 'public'
                               check (visibility in ('public', 'invited')),
  primary_solution_template_id uuid,       -- FK→content; app-validated (no DB FK, mirrors anchor_solution_id)
  replicated_from_mission_id   uuid        references public.missions (id) on delete set null,
  target_end_at                timestamptz,
  tags_cache                   text[]      not null default '{}',
  circle_count                 integer     not null default 0,
  member_count                 integer     not null default 0,
  problem_count                integer     not null default 0,
  like_count                   integer     not null default 0,
  save_count                   integer     not null default 0,
  share_count                  integer     not null default 0,
  comment_count                integer     not null default 0,
  follower_count               integer     not null default 0,
  view_count                   integer     not null default 0,
  created_by                   uuid        not null,
  deleted_at                   timestamptz,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now()
);

create index if not exists missions_slug_idx
  on public.missions (slug);

create index if not exists missions_status_scope_locality_idx
  on public.missions (status, scope_layer, locality_id);

create index if not exists missions_stage_idx
  on public.missions (current_stage);

create index if not exists missions_category_idx
  on public.missions (category_id);

create trigger set_missions_updated_at
  before update on public.missions
  for each row execute function public.set_updated_at();

alter table public.missions enable row level security;

-- Public read: active (non-draft), not deleted, visibility=public
create policy "missions_select" on public.missions
  for select using (
    (status != 'draft' and deleted_at is null and visibility = 'public')
    or owner_profile_id = auth.uid()
    or public.can_moderate()
  );

-- Insert: authenticated user sets themselves as created_by
create policy "missions_insert" on public.missions
  for insert with check (
    created_by = auth.uid()
    and auth.uid() is not null
  );

-- Update: owner or moderator
create policy "missions_update" on public.missions
  for update using (
    owner_profile_id = auth.uid()
    or created_by = auth.uid()
    or public.can_moderate()
  );

-- No DELETE policy — soft-delete via deleted_at

grant select on public.missions to anon, authenticated;
grant insert, update on public.missions to authenticated;

-- ---------------------------------------------------------------------------
-- mission_solution_templates — M:N mission ↔ solution template
-- (mirrors action_circle_problems naming convention)
-- ---------------------------------------------------------------------------
create table if not exists public.mission_solution_templates (
  mission_id   uuid  not null,  -- FK→missions; app-validated
  content_id   uuid  not null,  -- FK→content WHERE type='solution_template'; app-validated
  role         text  not null   default 'recommended'
               check (role in ('anchor', 'recommended', 'adopted')),
  position     integer not null default 0,
  added_by     uuid    not null,
  added_at     timestamptz not null default now(),
  primary key (mission_id, content_id)
);

create index if not exists mission_solution_templates_mission_idx
  on public.mission_solution_templates (mission_id, position);

alter table public.mission_solution_templates enable row level security;

-- Select: anyone who can see the parent mission
create policy "mission_solution_templates_select" on public.mission_solution_templates
  for select using (
    public.auth_can_see('mission', mission_id)
  );

-- Insert: mission owner / editorial
create policy "mission_solution_templates_insert" on public.mission_solution_templates
  for insert with check (
    auth.uid() is not null
    and (
      added_by = auth.uid()
      and exists (
        select 1 from public.missions m
        where m.id = mission_id
          and (m.owner_profile_id = auth.uid() or m.created_by = auth.uid())
      )
      or public.can_moderate()
    )
  );

-- Delete: mission owner / editorial
create policy "mission_solution_templates_delete" on public.mission_solution_templates
  for delete using (
    exists (
      select 1 from public.missions m
      where m.id = mission_id
        and (m.owner_profile_id = auth.uid() or m.created_by = auth.uid())
    )
    or public.can_moderate()
  );

grant select on public.mission_solution_templates to anon, authenticated;
grant insert, delete on public.mission_solution_templates to authenticated;

-- =============================================================================
-- ADR-006: Widen 8 polymorphic IN-list CHECKs to include 'mission'
-- Strategy: find constraint by pg_get_constraintdef pattern, drop, re-add named.
-- Non-destructive — the new set is a strict superset of the old set.
-- NOT VALID → VALIDATE avoids a long table lock (fine for small test DB too).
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
-- 2. user_follows.entity_type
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
    'locality', 'tag', 'action_circle', 'local_circle',
    'profile', 'planning_region', 'stakeholder', 'mission'
  )) not valid;
alter table public.user_follows validate constraint user_follows_entity_type_check;

-- ---------------------------------------------------------------------------
-- 3. media.entity_type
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
-- 4. entity_tags.entity_type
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
-- 5. endorsements.entity_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.endorsements'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%';
  if _n is not null then
    execute 'alter table public.endorsements drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.endorsements
  add constraint endorsements_entity_type_check
  check (entity_type in (
    'content', 'action_circle', 'organization', 'stakeholder', 'mission'
  )) not valid;
alter table public.endorsements validate constraint endorsements_entity_type_check;

-- ---------------------------------------------------------------------------
-- 6. entity_stakeholders.entity_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.entity_stakeholders'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%';
  if _n is not null then
    execute 'alter table public.entity_stakeholders drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.entity_stakeholders
  add constraint entity_stakeholders_entity_type_check
  check (entity_type in ('content', 'action_circle', 'mission')) not valid;
alter table public.entity_stakeholders validate constraint entity_stakeholders_entity_type_check;

-- ---------------------------------------------------------------------------
-- 7. impact_metrics.entity_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.impact_metrics'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%';
  if _n is not null then
    execute 'alter table public.impact_metrics drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.impact_metrics
  add constraint impact_metrics_entity_type_check
  check (entity_type in ('action_circle', 'content', 'subproject', 'mission')) not valid;
alter table public.impact_metrics validate constraint impact_metrics_entity_type_check;

-- ---------------------------------------------------------------------------
-- 8. stage_transitions.entity_type
-- ---------------------------------------------------------------------------
do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.stage_transitions'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%entity_type%';
  if _n is not null then
    execute 'alter table public.stage_transitions drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.stage_transitions
  add constraint stage_transitions_entity_type_check
  check (entity_type in ('content', 'action_circle', 'mission')) not valid;
alter table public.stage_transitions validate constraint stage_transitions_entity_type_check;

-- Note: embeddings.entity_type uses check (char_length(entity_type) BETWEEN 1 AND 64)
-- — a length constraint, not an IN-list. 'mission' (7 chars) already satisfies it.
-- No widening needed for embeddings. (ADR 006 §2 plan note: "subject_type" was
-- a blueprint column name; the shipped column is entity_type with char_length check.)

-- =============================================================================
-- ADR-006: Update auth_can_see() with a 'mission' visibility arm
-- Full function replacement required (CREATE OR REPLACE).
-- =============================================================================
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
  'Polymorphic visibility gate for cross-cutting attachment tables. '
  'STABLE SECURITY DEFINER — result cached per statement; bypasses recursive RLS. '
  'Canonical entity_type set frozen wide (decisions C6 + ADR 006 adds mission). '
  'Forward entity types default public; tighten each CASE arm when the table ships.';
