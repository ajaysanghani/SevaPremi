-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 5 · Cross-cutting attachments (polymorphic)
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: media, reactions, comments, flags, moderation_actions,
--         revisions, entity_relations,
--         share_events (PARTITION BY RANGE monthly), share_attributions,
--         referral_clickthroughs
-- All use auth_can_see(entity_type, entity_id) for RLS.
-- =============================================================================

-- HR7 clean-slate: drop P1 share_attributions (same name, same schema, but P1
-- creates policy 'share_attributions_select' which v2 tries to create again).
drop table if exists public.share_attributions cascade;

-- ---------------------------------------------------------------------------
-- media  (GENERALISE ← post_media)
-- ---------------------------------------------------------------------------
create table if not exists public.media (
  id                  uuid    primary key default gen_random_uuid(),
  entity_type         text    not null
                      check (entity_type in (
                        'content', 'action_circle', 'local_circle', 'event',
                        'sevashop_listing', 'compass_corpus_item', 'micro_grant',
                        'yatra', 'SwaVikas_module'
                      )),
  entity_id           uuid    not null,
  kind                text    not null check (kind in ('image', 'video', 'audio')),
  -- file storage triple
  file_bucket         text,
  file_key            text,
  file_visibility     text    check (file_visibility in ('public', 'private', 'pii')),
  alt_text            text,
  -- captions storage triple (video a11y)
  captions_bucket     text,
  captions_key        text,
  captions_visibility text    check (captions_visibility in ('public', 'private', 'pii')),
  -- PII-classified transcript (audio/video a11y)
  transcript          text,
  width               integer,
  height              integer,
  duration_s          integer,
  position            integer not null default 0,
  created_by          uuid    not null,
  created_at          timestamptz not null default now()
  -- Immutable — no updated_at
);

create index if not exists media_entity_position_idx
  on public.media (entity_type, entity_id, position);

alter table public.media enable row level security;

create policy "media_select" on public.media
  for select using (public.auth_can_see(entity_type, entity_id));

create policy "media_insert" on public.media
  for insert with check (
    auth.uid() is not null
    and public.auth_can_see(entity_type, entity_id)
  );

-- Immutable: no UPDATE/DELETE policies

-- ---------------------------------------------------------------------------
-- reactions  (GENERALISE ← post_reactions)
-- Composite PK: one user can hold multiple kinds simultaneously (like + verify + save)
-- ---------------------------------------------------------------------------
create table if not exists public.reactions (
  entity_type  text  not null,
  entity_id    uuid  not null,
  user_id      uuid  not null,
  kind         text  not null check (kind in ('like', 'verify', 'save', 'share')),
  created_at   timestamptz not null default now(),
  primary key (entity_type, entity_id, user_id, kind)
);

create index if not exists reactions_entity_idx
  on public.reactions (entity_type, entity_id);

-- Append-only: no updated_at
alter table public.reactions enable row level security;

create policy "reactions_select" on public.reactions
  for select using (public.auth_can_see(entity_type, entity_id));

create policy "reactions_insert" on public.reactions
  for insert with check (
    user_id = auth.uid()
    and public.auth_can_see(entity_type, entity_id)
  );

-- Delete = unreact
create policy "reactions_delete" on public.reactions
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- comments  (NEW — polymorphic; CLAUDE.md §)
-- ---------------------------------------------------------------------------
create table if not exists public.comments (
  id                 uuid  primary key default gen_random_uuid(),
  commentable_type   text  not null
                     check (commentable_type in (
                       'content', 'action_circle', 'local_circle', 'event',
                       'sevashop_listing', 'SwaVikas_track', 'SwaVikas_module',
                       'yatra', 'webinar'
                     )),
  commentable_id     uuid  not null,
  author_id          uuid  not null,
  body_md            text  not null,
  parent_comment_id  uuid  references public.comments (id) on delete cascade,
  moderation_state   text  not null default 'visible'
                     check (moderation_state in ('visible', 'hidden', 'removed')),
  flagged_at         timestamptz,
  flagged_reason     text,
  edited_at          timestamptz,
  deleted_at         timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists comments_commentable_idx
  on public.comments (commentable_type, commentable_id, created_at);

create index if not exists comments_author_idx
  on public.comments (author_id);

-- Guard: only one reply level (no reply-to-reply)
create or replace function public.guard_comment_reply_depth()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.parent_comment_id is not null then
    if exists (
      select 1 from public.comments
      where id = new.parent_comment_id and parent_comment_id is not null
    ) then
      raise exception 'comments only support one reply level (no reply-to-reply)';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_comment_reply_depth
  before insert on public.comments
  for each row execute function public.guard_comment_reply_depth();

create trigger set_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

alter table public.comments enable row level security;

create policy "comments_select" on public.comments
  for select using (
    moderation_state = 'visible'
    and deleted_at is null
    and public.auth_can_see(commentable_type, commentable_id)
  );

create policy "comments_insert" on public.comments
  for insert with check (
    author_id = auth.uid()
    and auth.uid() is not null
    and public.auth_can_see(commentable_type, commentable_id)
  );

-- Author can edit within 15 min; editorial any time
create policy "comments_update" on public.comments
  for update using (
    (author_id = auth.uid() and created_at > now() - interval '15 minutes')
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- flags  (GENERALISE ← post_flags; private — never public)
-- ---------------------------------------------------------------------------
create table if not exists public.flags (
  id           uuid  primary key default gen_random_uuid(),
  entity_type  text  not null,
  entity_id    uuid  not null,
  reporter_id  uuid,  -- nullable: anon reports allowed
  reason       text  not null
               check (reason in (
                 'spam', 'abuse', 'misinformation', 'off_topic',
                 'duplicate', 'illegal', 'other'
               )),
  status       text  not null default 'open'
               check (status in ('open', 'reviewing', 'upheld', 'dismissed')),
  resolved_by  uuid,
  resolved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists flags_entity_idx
  on public.flags (entity_type, entity_id);

create trigger set_flags_updated_at
  before update on public.flags
  for each row execute function public.set_updated_at();

alter table public.flags enable row level security;

-- Private: reporter or moderator only
create policy "flags_select" on public.flags
  for select using (
    reporter_id = auth.uid()
    or public.can_moderate()
  );

-- Anon + auth can report
create policy "flags_insert" on public.flags
  for insert with check (
    reporter_id is null
    or reporter_id = auth.uid()
  );

-- Moderator resolves
create policy "flags_update" on public.flags
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- moderation_actions  (GENERALISE ← post_moderation_actions; append-only)
-- ---------------------------------------------------------------------------
create table if not exists public.moderation_actions (
  id            uuid  primary key default gen_random_uuid(),
  entity_type   text  not null,
  entity_id     uuid  not null,
  moderator_id  uuid  not null,
  action        text  not null
                check (action in (
                  'hide', 'unhide', 'remove', 'restore', 'feature', 'unfeature',
                  'warn_author', 'adopt_editorial', 'lock', 'unlock'
                )),
  reason        text,
  created_at    timestamptz not null default now()
  -- Append-only: no updated_at
);

create index if not exists moderation_actions_entity_idx
  on public.moderation_actions (entity_type, entity_id);

alter table public.moderation_actions enable row level security;

create policy "moderation_actions_select" on public.moderation_actions
  for select using (public.can_moderate());

-- Moderator insert only
create policy "moderation_actions_insert" on public.moderation_actions
  for insert with check (public.can_moderate());

-- No UPDATE/DELETE policies (append-only invariant)

-- ---------------------------------------------------------------------------
-- revisions  (GENERALISE ← post_revisions; append-only; service/trigger write)
-- ---------------------------------------------------------------------------
create table if not exists public.revisions (
  id           uuid  primary key default gen_random_uuid(),
  entity_type  text  not null,
  entity_id    uuid  not null,
  locale       text,
  editor_id    uuid  not null,
  title_before text,
  body_before  text,
  created_at   timestamptz not null default now()
  -- Append-only: no updated_at
);

create index if not exists revisions_entity_idx
  on public.revisions (entity_type, entity_id);

alter table public.revisions enable row level security;

-- Author or moderator can read their own revisions
create policy "revisions_select" on public.revisions
  for select using (
    editor_id = auth.uid()
    or public.can_moderate()
  );

-- Service/trigger only — no authenticated INSERT policy

-- No UPDATE/DELETE policies (append-only)

-- ---------------------------------------------------------------------------
-- entity_relations  (GENERALISE ← post_relations/problem_relations)
-- ---------------------------------------------------------------------------
create table if not exists public.entity_relations (
  from_type    text    not null,
  from_id      uuid    not null,
  to_type      text    not null,
  to_id        uuid    not null,
  kind         text    not null
               check (kind in (
                 'related_to', 'causes', 'caused_by', 'duplicate_of',
                 'derived_from', 'parent_of', 'child_of', 'addresses'
               )),
  created_by   uuid    not null,
  evidence_md  text,
  strength     numeric(5, 4),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (from_type, from_id, to_type, to_id, kind)
);

create index if not exists entity_relations_from_idx
  on public.entity_relations (from_type, from_id);

create index if not exists entity_relations_to_idx
  on public.entity_relations (to_type, to_id);

create trigger set_entity_relations_updated_at
  before update on public.entity_relations
  for each row execute function public.set_updated_at();

alter table public.entity_relations enable row level security;

create policy "entity_relations_select" on public.entity_relations
  for select using (
    public.auth_can_see(from_type, from_id)
    and public.auth_can_see(to_type, to_id)
  );

create policy "entity_relations_insert" on public.entity_relations
  for insert with check (
    created_by = auth.uid()
    and public.auth_can_see(from_type, from_id)
  );

create policy "entity_relations_update" on public.entity_relations
  for update using (
    created_by = auth.uid()
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- share_events  (PARTITION BY RANGE (created_at) monthly; append-only)
-- R3 fix 22 May 2026 — partitioned at freeze, not converted later.
-- ---------------------------------------------------------------------------
create table if not exists public.share_events (
  id           uuid        not null default gen_random_uuid(),
  entity_type  text        not null,
  entity_id    uuid        not null,
  channel      text        not null,
  user_id      uuid,
  ip_hash      text,
  created_at   timestamptz not null default now()
) partition by range (created_at);

create index if not exists share_events_entity_idx
  on public.share_events (entity_type, entity_id);

-- Initial 6-month partitions (2026-05 through 2026-10)
create table if not exists public.share_events_2026_05
  partition of public.share_events
  for values from ('2026-05-01') to ('2026-06-01');

create table if not exists public.share_events_2026_06
  partition of public.share_events
  for values from ('2026-06-01') to ('2026-07-01');

create table if not exists public.share_events_2026_07
  partition of public.share_events
  for values from ('2026-07-01') to ('2026-08-01');

create table if not exists public.share_events_2026_08
  partition of public.share_events
  for values from ('2026-08-01') to ('2026-09-01');

create table if not exists public.share_events_2026_09
  partition of public.share_events
  for values from ('2026-09-01') to ('2026-10-01');

create table if not exists public.share_events_2026_10
  partition of public.share_events
  for values from ('2026-10-01') to ('2026-11-01');

-- RLS on parent; inherits to partitions
alter table public.share_events enable row level security;

create policy "share_events_select" on public.share_events
  for select using (
    user_id = auth.uid()
    or public.can_moderate()
  );

-- Anon + auth can insert share events
create policy "share_events_insert" on public.share_events
  for insert with check (
    user_id is null
    or user_id = auth.uid()
  );

-- Append-only: no UPDATE/DELETE

-- ---------------------------------------------------------------------------
-- share_attributions
-- ---------------------------------------------------------------------------
create table if not exists public.share_attributions (
  share_event_id    uuid  primary key,
  ref_code          text  not null unique,
  attributed_user_id uuid,
  attributed_at     timestamptz,
  created_at        timestamptz not null default now()
  -- Append-only: no updated_at
);

alter table public.share_attributions enable row level security;

-- Service-only reads + writes (attribution engine)
create policy "share_attributions_select" on public.share_attributions
  for select using (
    attributed_user_id = auth.uid()
    or public.can_moderate()
  );

-- Service role only — no authenticated INSERT policy

-- ---------------------------------------------------------------------------
-- referral_clickthroughs  (RENAME ← story_to_vastra_clickthroughs)
-- ---------------------------------------------------------------------------
create table if not exists public.referral_clickthroughs (
  id           uuid  primary key default gen_random_uuid(),
  entity_type  text  not null
               check (entity_type in ('content', 'sevashop_listing')),
  entity_id    uuid  not null,
  target_kind  text  not null,
  target_url   text,
  user_id      uuid,
  ip_hash      text,
  created_at   timestamptz not null default now()
  -- Append-only: no updated_at
);

create index if not exists referral_clickthroughs_entity_idx
  on public.referral_clickthroughs (entity_type, entity_id);

alter table public.referral_clickthroughs enable row level security;

create policy "referral_clickthroughs_select" on public.referral_clickthroughs
  for select using (
    user_id = auth.uid()
    or public.can_moderate()
  );

-- Anon + auth can log clicks
create policy "referral_clickthroughs_insert" on public.referral_clickthroughs
  for insert with check (
    user_id is null
    or user_id = auth.uid()
  );
