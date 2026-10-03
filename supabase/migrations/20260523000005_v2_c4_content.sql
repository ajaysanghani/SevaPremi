-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 4 · Content core + sidecars
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: content, content_i18n, problem_details, idea_details,
--         solution_details, story_details, inspiration_details,
--         content_duplicate_suggestions, content_features, retrospectives
-- (solution_template_steps/edges/step_types: on-ship)
-- =============================================================================

-- HR7 clean-slate: drop P1 sidecar tables that v2 recreates with content_id PK
-- (P1 used post_id; policies reference public.content which doesn't exist in P1).
-- CASCADE removes FK constraints from still-live P1 tables without dropping them.
drop table if exists public.inspiration_details cascade;
drop table if exists public.idea_details cascade;
drop table if exists public.solution_details cascade;
drop table if exists public.problem_details cascade;

-- ---------------------------------------------------------------------------
-- content (RENAME ← posts; clean-slate v2 table)
-- ---------------------------------------------------------------------------
create table if not exists public.content (
  id                    uuid    primary key default gen_random_uuid(),
  type                  text    not null
                        check (type in (
                          'problem', 'idea', 'solution_template',
                          'story', 'inspiration', 'news'
                        )),
  slug                  text    not null unique,
  author_id             uuid    not null,
  locality_id           uuid,
  category_id           uuid,
  source_lang           text    not null default 'en',
  source_modality       text    not null default 'text'
                        check (source_modality in ('text', 'voice', 'image_ocr')),
  visibility            text    not null default 'public'
                        check (visibility in ('public', 'unlisted', 'private')),
  moderation_state      text    not null default 'visible'
                        check (moderation_state in (
                          'visible', 'under_review', 'hidden', 'removed'
                        )),
  current_stage         text,
  stage_entered_at      timestamptz,
  canonical_content_id  uuid,
  is_editorial          boolean not null default false,
  adopted_from_editorial boolean not null default false,
  adopted_at            timestamptz,
  adopted_by            uuid,
  -- static OG image storage triple
  static_og_bucket      text,
  static_og_key         text,
  static_og_visibility  text    check (static_og_visibility in ('public', 'private', 'pii')),
  geo_blocked_in        text[]  not null default '{}',
  -- trigger-maintained from entity_tags (source of truth)
  tags_cache            text[]  not null default '{}',
  like_count            integer not null default 0,
  verify_count          integer not null default 0,
  save_count            integer not null default 0,
  share_count           integer not null default 0,
  comment_count         integer not null default 0,
  flag_count            integer not null default 0,
  view_count            integer not null default 0,
  deleted_at            timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists content_type_state_idx
  on public.content (type, moderation_state, visibility);

create index if not exists content_locality_idx
  on public.content (locality_id);

create index if not exists content_category_idx
  on public.content (category_id);

create index if not exists content_stage_idx
  on public.content (current_stage);

create index if not exists content_author_idx
  on public.content (author_id);

create index if not exists content_tags_cache_gin_idx
  on public.content using gin (tags_cache);

create trigger set_content_updated_at
  before update on public.content
  for each row execute function public.set_updated_at();

alter table public.content enable row level security;

create policy "content_select" on public.content
  for select using (
    (visibility = 'public' and moderation_state = 'visible' and deleted_at is null)
    or author_id = auth.uid()
    or public.can_moderate()
  );

create policy "content_insert" on public.content
  for insert with check (
    author_id = auth.uid()
    and auth.uid() is not null
  );

create policy "content_update" on public.content
  for update using (
    author_id = auth.uid()
    or public.can_moderate()
  );

-- No DELETE — soft-delete via deleted_at

-- ---------------------------------------------------------------------------
-- content_i18n (RENAME ← post_i18n)
-- ---------------------------------------------------------------------------
create table if not exists public.content_i18n (
  content_id  uuid  not null references public.content (id) on delete cascade,
  locale      text  not null,
  title       text  not null,
  body_md     text,
  summary_md  text,
  -- FTS vector generated from title + body_md
  search_tsv  tsvector generated always as (
    to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(body_md, ''))
  ) stored,
  source      text  not null default 'human'
              check (source in ('human', 'machine')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (content_id, locale)
);

create index if not exists content_i18n_search_tsv_idx
  on public.content_i18n using gin (search_tsv);

create trigger set_content_i18n_updated_at
  before update on public.content_i18n
  for each row execute function public.set_updated_at();

alter table public.content_i18n enable row level security;

-- Mirror parent content visibility
create policy "content_i18n_select" on public.content_i18n
  for select using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (
          (c.visibility = 'public' and c.moderation_state = 'visible' and c.deleted_at is null)
          or c.author_id = auth.uid()
          or public.can_moderate()
        )
    )
  );

create policy "content_i18n_insert" on public.content_i18n
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

create policy "content_i18n_update" on public.content_i18n
  for update using (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- problem_details
-- ---------------------------------------------------------------------------
create table if not exists public.problem_details (
  content_id         uuid    primary key references public.content (id) on delete cascade,
  severity           smallint check (severity between 1 and 5),
  status             text    not null default 'reported'
                     check (status in (
                       'reported', 'acknowledged', 'in_progress', 'resolved', 'archived'
                     )),
  pincode            text,
  lat                numeric(9, 6),
  lng                numeric(9, 6),
  beneficiary_count  integer,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create trigger set_problem_details_updated_at
  before update on public.problem_details
  for each row execute function public.set_updated_at();

alter table public.problem_details enable row level security;

create policy "problem_details_select" on public.problem_details
  for select using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (
          (c.visibility = 'public' and c.moderation_state = 'visible' and c.deleted_at is null)
          or c.author_id = auth.uid()
          or public.can_moderate()
        )
    )
  );

create policy "problem_details_insert" on public.problem_details
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
  );

create policy "problem_details_update" on public.problem_details
  for update using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
  );

-- ---------------------------------------------------------------------------
-- idea_details
-- ---------------------------------------------------------------------------
create table if not exists public.idea_details (
  content_id          uuid  primary key references public.content (id) on delete cascade,
  parent_problem_id   uuid  references public.content (id) on delete restrict,
  summary_md          text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Trigger: enforce parent_problem_id references a content row of type='problem'
create or replace function public.check_idea_parent_is_problem()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.parent_problem_id is not null then
    if not exists (
      select 1 from public.content
      where id = new.parent_problem_id and type = 'problem'
    ) then
      raise exception 'idea_details.parent_problem_id must reference a content row of type=problem';
    end if;
  end if;
  return new;
end;
$$;

create trigger check_idea_parent_is_problem
  before insert or update on public.idea_details
  for each row execute function public.check_idea_parent_is_problem();

create trigger set_idea_details_updated_at
  before update on public.idea_details
  for each row execute function public.set_updated_at();

alter table public.idea_details enable row level security;

create policy "idea_details_select" on public.idea_details
  for select using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (
          (c.visibility = 'public' and c.moderation_state = 'visible' and c.deleted_at is null)
          or c.author_id = auth.uid()
          or public.can_moderate()
        )
    )
  );

create policy "idea_details_insert" on public.idea_details
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
  );

create policy "idea_details_update" on public.idea_details
  for update using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
  );

-- ---------------------------------------------------------------------------
-- solution_details
-- ---------------------------------------------------------------------------
create table if not exists public.solution_details (
  content_id                      uuid    primary key references public.content (id) on delete cascade,
  methodology_md                  text,
  materials_required              text[]  not null default '{}',
  estimated_duration_days         integer,
  estimated_cost_inr_min          numeric(12, 2),
  estimated_cost_inr_max          numeric(12, 2),
  estimated_volunteers_min        integer,
  workflow_state                  text    not null default 'draft'
                                  check (workflow_state in (
                                    'draft', 'in_review', 'active', 'rejected', 'archived'
                                  )),
  beneficiary_validation_status   text    not null default 'pending'
                                  check (beneficiary_validation_status in (
                                    'pending', 'validated', 'waived'
                                  )),
  submitted_for_review_at         timestamptz,
  verified_by                     uuid,
  verified_at                     timestamptz,
  verification_notes              text,
  rejected_at                     timestamptz,
  rejected_reason                 text,
  adopted_count                   integer not null default 0,
  inspired_by_content_id          uuid    references public.content (id) on delete set null,
  created_at                      timestamptz not null default now(),
  updated_at                      timestamptz not null default now()
);

create trigger set_solution_details_updated_at
  before update on public.solution_details
  for each row execute function public.set_updated_at();

alter table public.solution_details enable row level security;

-- Public read where workflow_state='active'; author (draft) + verifier + editorial
create policy "solution_details_select" on public.solution_details
  for select using (
    workflow_state = 'active'
    or exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
    or public.is_verifier()
  );

create policy "solution_details_insert" on public.solution_details
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
  );

create policy "solution_details_update" on public.solution_details
  for update using (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
    or public.is_verifier()
    or public.can_moderate()
  );

-- Guard: author cannot jump draft→active (must go through in_review)
create or replace function public.guard_solution_workflow_state()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.workflow_state = 'draft' and new.workflow_state = 'active'
     and not public.can_moderate() and not public.is_verifier() then
    raise exception 'solution cannot move draft→active without verifier/editorial approval';
  end if;
  return new;
end;
$$;

create trigger guard_solution_workflow_state
  before update on public.solution_details
  for each row execute function public.guard_solution_workflow_state();

-- ---------------------------------------------------------------------------
-- story_details
-- ---------------------------------------------------------------------------
create table if not exists public.story_details (
  content_id          uuid  primary key references public.content (id) on delete cascade,
  kind                text  not null default 'success'
                      check (kind in ('success', 'failure', 'interim')),
  action_circle_id    uuid,
  problem_content_id  uuid  references public.content (id) on delete set null,
  metrics             jsonb not null default '{}',
  captured_at         timestamptz,
  is_final            boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger set_story_details_updated_at
  before update on public.story_details
  for each row execute function public.set_updated_at();

alter table public.story_details enable row level security;

create policy "story_details_select" on public.story_details
  for select using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (
          (c.visibility = 'public' and c.moderation_state = 'visible' and c.deleted_at is null)
          or c.author_id = auth.uid()
          or public.can_moderate()
        )
    )
  );

create policy "story_details_insert" on public.story_details
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
  );

create policy "story_details_update" on public.story_details
  for update using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
  );

-- ---------------------------------------------------------------------------
-- inspiration_details
-- ---------------------------------------------------------------------------
create table if not exists public.inspiration_details (
  content_id                  uuid  primary key references public.content (id) on delete cascade,
  source_url                  text,
  source_platform             text
                              check (source_platform in (
                                'youtube', 'x', 'news', 'blog',
                                'facebook', 'instagram', 'tiktok', 'other'
                              )),
  source_creator_handle       text,
  source_language             text,
  source_thumbnail_bucket     text,
  source_thumbnail_key        text,
  source_thumbnail_visibility text check (source_thumbnail_visibility in ('public', 'private', 'pii')),
  inspires_solution_id        uuid,
  workflow_state              text  not null default 'draft'
                              check (workflow_state in (
                                'draft', 'in_review', 'active', 'rejected'
                              )),
  verified_by                 uuid,
  verified_at                 timestamptz,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create trigger set_inspiration_details_updated_at
  before update on public.inspiration_details
  for each row execute function public.set_updated_at();

alter table public.inspiration_details enable row level security;

create policy "inspiration_details_select" on public.inspiration_details
  for select using (
    workflow_state = 'active'
    or exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.can_moderate())
    )
  );

create policy "inspiration_details_insert" on public.inspiration_details
  for insert with check (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
  );

create policy "inspiration_details_update" on public.inspiration_details
  for update using (
    exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- content_duplicate_suggestions (RENAME ← post_duplicate_suggestions)
-- ---------------------------------------------------------------------------
create table if not exists public.content_duplicate_suggestions (
  id                    uuid  primary key default gen_random_uuid(),
  content_id            uuid  not null references public.content (id) on delete cascade,
  suggested_canonical_id uuid not null references public.content (id) on delete cascade,
  score                 numeric(6, 4),
  source                text  not null default 'heuristic'
                        check (source in ('heuristic', 'user', 'ai')),
  status                text  not null default 'open'
                        check (status in ('open', 'accepted', 'rejected')),
  suggested_by          uuid,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists content_dup_suggestions_content_idx
  on public.content_duplicate_suggestions (content_id);

create trigger set_content_duplicate_suggestions_updated_at
  before update on public.content_duplicate_suggestions
  for each row execute function public.set_updated_at();

alter table public.content_duplicate_suggestions enable row level security;

create policy "content_dup_suggestions_select" on public.content_duplicate_suggestions
  for select using (
    suggested_by = auth.uid()
    or exists (
      select 1 from public.content c
      where c.id = content_id and c.author_id = auth.uid()
    )
    or public.can_moderate()
  );

create policy "content_dup_suggestions_insert" on public.content_duplicate_suggestions
  for insert with check (auth.uid() is not null);

create policy "content_dup_suggestions_update" on public.content_duplicate_suggestions
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- content_features (RENAME ← post_features)
-- ---------------------------------------------------------------------------
create table if not exists public.content_features (
  id          uuid  primary key default gen_random_uuid(),
  content_id  uuid  not null references public.content (id) on delete cascade,
  scope       text  not null
              check (scope in ('homepage', 'locality', 'category', 'tag')),
  scope_value text,
  priority    integer not null default 0,
  starts_at   timestamptz,
  ends_at     timestamptz,
  featured_by uuid  not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists content_features_scope_idx
  on public.content_features (scope, scope_value);

create index if not exists content_features_content_idx
  on public.content_features (content_id);

create trigger set_content_features_updated_at
  before update on public.content_features
  for each row execute function public.set_updated_at();

alter table public.content_features enable row level security;

create policy "content_features_select" on public.content_features
  for select using (true);

create policy "content_features_insert" on public.content_features
  for insert with check (public.can_moderate());

create policy "content_features_update" on public.content_features
  for update using (public.can_moderate());

-- ---------------------------------------------------------------------------
-- retrospectives
-- ---------------------------------------------------------------------------
create table if not exists public.retrospectives (
  id           uuid  primary key default gen_random_uuid(),
  entity_type  text  not null
               check (entity_type in ('content', 'action_circle')),
  entity_id    uuid  not null,
  outcome      text  not null
               check (outcome in ('success', 'abandoned')),
  body_md      text,
  metrics      jsonb not null default '{}',
  authored_by  uuid  not null,
  authored_at  timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists retrospectives_entity_idx
  on public.retrospectives (entity_type, entity_id);

create trigger set_retrospectives_updated_at
  before update on public.retrospectives
  for each row execute function public.set_updated_at();

alter table public.retrospectives enable row level security;

create policy "retrospectives_select" on public.retrospectives
  for select using (true);

create policy "retrospectives_insert" on public.retrospectives
  for insert with check (
    authored_by = auth.uid()
    or public.can_moderate()
  );

create policy "retrospectives_update" on public.retrospectives
  for update using (
    authored_by = auth.uid()
    or public.can_moderate()
  );
