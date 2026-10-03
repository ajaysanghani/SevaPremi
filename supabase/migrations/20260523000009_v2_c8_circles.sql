-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 8 · Action Circles / missions
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: action_circles, action_circle_members, action_circle_problems,
--         subprojects, milestones, tasks, circle_obstacles,
--         impact_metrics, stage_transitions
-- (missions: on-ship)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- action_circles
-- ---------------------------------------------------------------------------
create table if not exists public.action_circles (
  id                  uuid      primary key default gen_random_uuid(),
  slug                text      not null unique,
  name                text      not null,
  description_md      text,
  anchor_solution_id  uuid,     -- no FK (may point at content; RESTRICT semantics enforced at app)
  locality_id         uuid,
  layer               text,
  cover_bucket        text,
  cover_key           text,
  cover_visibility    text      check (cover_visibility in ('public', 'private', 'pii')),
  status              text      not null default 'draft'
                      check (status in (
                        'draft', 'recruiting', 'running', 'completed', 'archived', 'stalled'
                      )),
  current_stage       text,
  stage_entered_at    timestamptz,
  visibility          text      not null default 'public'
                      check (visibility in ('public', 'invited')),
  is_open             boolean   not null default true,
  changeleader_count  smallint  not null default 0,
  mission_id          uuid,     -- NO DB FK (missions on-ship; R1 fix)
  member_count        integer   not null default 0,
  like_count          integer   not null default 0,
  share_count         integer   not null default 0,
  created_by          uuid      not null,
  deleted_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists action_circles_status_layer_idx
  on public.action_circles (status, layer, locality_id);
create index if not exists action_circles_stage_idx
  on public.action_circles (current_stage);

create trigger set_action_circles_updated_at
  before update on public.action_circles
  for each row execute function public.set_updated_at();

alter table public.action_circles enable row level security;

-- action_circles_insert does not reference action_circle_members — safe here.
create policy "action_circles_insert" on public.action_circles
  for insert with check (
    created_by = auth.uid()
    and auth.uid() is not null
  );

-- action_circles_select and action_circles_update reference action_circle_members
-- which is created below — deferred to after that table exists.

-- ---------------------------------------------------------------------------
-- action_circle_members (≤3 leaders trigger)
-- ---------------------------------------------------------------------------
create table if not exists public.action_circle_members (
  circle_id   uuid  not null references public.action_circles (id) on delete cascade,
  profile_id  uuid  not null,
  role        text  not null default 'contributor'
              check (role in ('leader', 'coordinator', 'contributor', 'volunteer')),
  joined_at   timestamptz not null default now(),
  left_at     timestamptz,
  invited_by  uuid,
  primary key (circle_id, profile_id)
);

create index if not exists action_circle_members_role_idx
  on public.action_circle_members (circle_id, role);

-- Guard: ≤3 leaders per circle
create or replace function public.guard_circle_leader_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'leader' then
    if (
      select count(*) from public.action_circle_members
      where circle_id = new.circle_id and role = 'leader' and left_at is null
    ) >= 3 then
      raise exception 'action_circle cannot have more than 3 leaders';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_circle_leader_count
  before insert on public.action_circle_members
  for each row execute function public.guard_circle_leader_count();

alter table public.action_circle_members enable row level security;

create policy "action_circle_members_select" on public.action_circle_members
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.action_circles c
      where c.id = circle_id and c.visibility = 'public'
    )
    or public.can_moderate()
  );

-- Leader or self-join for open circles
create policy "action_circle_members_insert" on public.action_circle_members
  for insert with check (
    auth.uid() is not null
    and (
      profile_id = auth.uid()
      or exists (
        select 1 from public.action_circle_members m2
        where m2.circle_id = circle_id
          and m2.profile_id = auth.uid()
          and m2.role = 'leader'
      )
    )
  );

create policy "action_circle_members_update" on public.action_circle_members
  for update using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.action_circle_members m2
      where m2.circle_id = circle_id
        and m2.profile_id = auth.uid()
        and m2.role = 'leader'
    )
    or public.can_moderate()
  );

-- Deferred action_circles policies (reference action_circle_members, now created above).
create policy "action_circles_select" on public.action_circles
  for select using (
    (visibility = 'public' and deleted_at is null)
    or created_by = auth.uid()
    or exists (
      select 1 from public.action_circle_members m
      where m.circle_id = id and m.profile_id = auth.uid()
    )
    or public.can_moderate()
  );

create policy "action_circles_update" on public.action_circles
  for update using (
    created_by = auth.uid()
    or exists (
      select 1 from public.action_circle_members m
      where m.circle_id = id
        and m.profile_id = auth.uid()
        and m.role = 'leader'
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- action_circle_problems
-- ---------------------------------------------------------------------------
create table if not exists public.action_circle_problems (
  circle_id   uuid  not null references public.action_circles (id) on delete cascade,
  content_id  uuid  not null,
  role        text,
  added_by    uuid  not null,
  added_at    timestamptz not null default now(),
  primary key (circle_id, content_id)
);

alter table public.action_circle_problems enable row level security;

create policy "action_circle_problems_select" on public.action_circle_problems
  for select using (public.auth_can_see('action_circle', circle_id));

create policy "action_circle_problems_insert" on public.action_circle_problems
  for insert with check (
    added_by = auth.uid()
    and public.auth_can_see('action_circle', circle_id)
  );

-- ---------------------------------------------------------------------------
-- subprojects
-- ---------------------------------------------------------------------------
create table if not exists public.subprojects (
  id            uuid    primary key default gen_random_uuid(),
  circle_id     uuid    not null references public.action_circles (id) on delete cascade,
  kind          text    not null
                check (kind in (
                  'research', 'funding', 'events', 'promotion', 'outreach',
                  'advocacy', 'monitoring', 'legal_action', 'procurement', 'other'
                )),
  name          text    not null,
  goal_md       text,
  lead_profile_id uuid,
  status        text    not null default 'draft'
                check (status in ('draft', 'active', 'completed', 'archived')),
  budget_paise  bigint,
  started_at    timestamptz,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists subprojects_circle_idx on public.subprojects (circle_id);

create trigger set_subprojects_updated_at
  before update on public.subprojects
  for each row execute function public.set_updated_at();

alter table public.subprojects enable row level security;

create policy "subprojects_select" on public.subprojects
  for select using (public.auth_can_see('action_circle', circle_id));

create policy "subprojects_insert" on public.subprojects
  for insert with check (
    auth.uid() is not null
    and public.auth_can_see('action_circle', circle_id)
  );

create policy "subprojects_update" on public.subprojects
  for update using (
    public.auth_can_see('action_circle', circle_id)
    and (
      exists (
        select 1 from public.action_circle_members m
        where m.circle_id = circle_id
          and m.profile_id = auth.uid()
          and m.role in ('leader', 'coordinator')
      )
      or public.can_moderate()
    )
  );

-- ---------------------------------------------------------------------------
-- milestones
-- ---------------------------------------------------------------------------
create table if not exists public.milestones (
  id                  uuid  primary key default gen_random_uuid(),
  circle_id           uuid  not null references public.action_circles (id) on delete cascade,
  subproject_id       uuid  references public.subprojects (id) on delete cascade,
  title               text  not null,
  description_md      text,
  target_date         date,
  completed_at        timestamptz,
  evidence_content_id uuid,
  status              text  not null default 'pending',
  created_by          uuid  not null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists milestones_circle_idx on public.milestones (circle_id);

create trigger set_milestones_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

alter table public.milestones enable row level security;

create policy "milestones_select" on public.milestones
  for select using (public.auth_can_see('action_circle', circle_id));

create policy "milestones_insert" on public.milestones
  for insert with check (
    created_by = auth.uid()
    and public.auth_can_see('action_circle', circle_id)
  );

create policy "milestones_update" on public.milestones
  for update using (
    public.auth_can_see('action_circle', circle_id)
    and (
      created_by = auth.uid()
      or exists (
        select 1 from public.action_circle_members m
        where m.circle_id = circle_id
          and m.profile_id = auth.uid()
          and m.role in ('leader', 'coordinator')
      )
      or public.can_moderate()
    )
  );

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id                   uuid  primary key default gen_random_uuid(),
  circle_id            uuid  not null references public.action_circles (id) on delete cascade,
  subproject_id        uuid  references public.subprojects (id) on delete cascade,
  milestone_id         uuid  references public.milestones (id) on delete set null,
  title                text  not null,
  kind                 text  not null default 'other'
                       check (kind in (
                         'crowdfund', 'vendor_hire', 'volunteer',
                         'docs', 'event', 'outreach', 'other'
                       )),
  assignee_profile_id  uuid,
  status               text  not null default 'open',
  due_on               date,
  created_by           uuid  not null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists tasks_circle_idx on public.tasks (circle_id);
create index if not exists tasks_assignee_idx on public.tasks (assignee_profile_id);

create trigger set_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;

create policy "tasks_select" on public.tasks
  for select using (public.auth_can_see('action_circle', circle_id));

create policy "tasks_insert" on public.tasks
  for insert with check (
    created_by = auth.uid()
    and public.auth_can_see('action_circle', circle_id)
  );

create policy "tasks_update" on public.tasks
  for update using (
    public.auth_can_see('action_circle', circle_id)
    and (
      created_by = auth.uid()
      or assignee_profile_id = auth.uid()
      or public.can_moderate()
    )
  );

-- ---------------------------------------------------------------------------
-- circle_obstacles
-- ---------------------------------------------------------------------------
create table if not exists public.circle_obstacles (
  id           uuid  primary key default gen_random_uuid(),
  circle_id    uuid  not null references public.action_circles (id) on delete cascade,
  category     text  not null default 'other'
               check (category in (
                 'funding', 'regulatory', 'stakeholder_unresponsive', 'data_missing',
                 'community_disagreement', 'expertise_gap', 'unclear_ownership', 'other'
               )),
  description  text,
  reported_by  uuid  not null,
  reported_at  timestamptz not null default now(),
  resolved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists circle_obstacles_circle_idx on public.circle_obstacles (circle_id);

create trigger set_circle_obstacles_updated_at
  before update on public.circle_obstacles
  for each row execute function public.set_updated_at();

alter table public.circle_obstacles enable row level security;

create policy "circle_obstacles_select" on public.circle_obstacles
  for select using (public.auth_can_see('action_circle', circle_id));

create policy "circle_obstacles_insert" on public.circle_obstacles
  for insert with check (
    reported_by = auth.uid()
    and public.auth_can_see('action_circle', circle_id)
  );

create policy "circle_obstacles_update" on public.circle_obstacles
  for update using (
    (reported_by = auth.uid() or public.can_moderate())
    and public.auth_can_see('action_circle', circle_id)
  );

-- ---------------------------------------------------------------------------
-- impact_metrics (polymorphic KPIs)
-- ---------------------------------------------------------------------------
create table if not exists public.impact_metrics (
  id            uuid     primary key default gen_random_uuid(),
  entity_type   text     not null
                check (entity_type in ('action_circle', 'content', 'subproject')),
  entity_id     uuid     not null,
  metric_name   text     not null,
  value         numeric(14, 4) not null,
  unit          text,
  sdg_target_id uuid,
  verifier_id   uuid,
  recorded_at   timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists impact_metrics_entity_idx
  on public.impact_metrics (entity_type, entity_id);

create trigger set_impact_metrics_updated_at
  before update on public.impact_metrics
  for each row execute function public.set_updated_at();

alter table public.impact_metrics enable row level security;

create policy "impact_metrics_select" on public.impact_metrics
  for select using (true);

create policy "impact_metrics_insert" on public.impact_metrics
  for insert with check (
    auth.uid() is not null
    and (
      public.is_verifier()
      or public.can_moderate()
      or (
        entity_type = 'action_circle'
        and exists (
          select 1 from public.action_circle_members m
          where m.circle_id = entity_id
            and m.profile_id = auth.uid()
            and m.role = 'leader'
        )
      )
    )
  );

create policy "impact_metrics_update" on public.impact_metrics
  for update using (public.is_verifier() or public.can_moderate());

-- ---------------------------------------------------------------------------
-- stage_transitions (append-only; service/trigger write)
-- ---------------------------------------------------------------------------
create table if not exists public.stage_transitions (
  id            uuid  primary key default gen_random_uuid(),
  entity_type   text  not null
                check (entity_type in ('content', 'action_circle')),
  entity_id     uuid  not null,
  from_stage    text,
  to_stage      text  not null,
  occurred_at   timestamptz not null default now(),
  actor_id      uuid,
  reason        text,
  created_at    timestamptz not null default now()
  -- Append-only: no updated_at
);

create index if not exists stage_transitions_entity_occurred_idx
  on public.stage_transitions (entity_type, entity_id, occurred_at);

alter table public.stage_transitions enable row level security;

create policy "stage_transitions_select" on public.stage_transitions
  for select using (true);

-- Service/trigger only — no authenticated INSERT policy.
-- No UPDATE/DELETE policies (append-only invariant).
