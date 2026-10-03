-- =============================================================================
-- P2.5 (PR 1): solution_details — Solution Template extension table + RLS
--                                + verifier role + status-transition trigger
-- Branch: claude/p2.5-pr1-schema-rls
-- Slot:   20260512000010
-- Apply to: SevaPremi-Test first; auto-dispatch then surfaces the Live
--           approval (this migration is all-safe per the classifier:
--           CREATE TABLE / CREATE POLICY / CREATE TRIGGER / DROP CONSTRAINT
--           IF EXISTS / ADD CONSTRAINT — no data touched on existing tables).
--
-- Plan: .claude/plans/p2.5-solution-templates.md  PR 1.
--
-- Hard rules satisfied:
--   1. RLS-first. Negative tests in packages/db/src/__tests__/.
--   3. AI never silently writes. AI screening writes to ai_suggestions
--      (wired in PR 5); this PR adds no AI hooks.
--   7. One table + its RLS + its trigger per PR (no UI in this PR).
--
-- Sequencing note:
--   PR 0 (PR #57, merged) shipped the Zod contracts including the
--   four legal status transitions. This migration mirrors those exact
--   transitions in a database trigger so the contract is enforced
--   at both layers. Keep them in sync — if the validator changes,
--   update enforce_solution_status_transition() and vice versa.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. moderator_roles: add 'verifier' to the role check.
--    Pattern is identical to how saathi_admin was added in 20260509000010.
--    DROP CONSTRAINT IF EXISTS + ADD CONSTRAINT is the idempotent
--    recreation pattern recognised as safe by the migration-safety linter.
-- -----------------------------------------------------------------------------
alter table public.moderator_roles
  drop constraint if exists moderator_roles_role_check;

alter table public.moderator_roles
  add constraint moderator_roles_role_check
  check (role in (
    'super_admin',
    'content_admin',
    'moderator',
    'limits_admin',
    'saathi_admin',
    'verifier'
  ));

-- -----------------------------------------------------------------------------
-- 2. is_verifier() helper. Mirrors is_saathi_admin() shape.
--    Includes super_admin so anyone with super_admin can also act as a
--    verifier. Optional scope_category match: a domain-scoped verifier
--    (e.g. scope_category='health') validates only health templates.
--    The scope check is applied at the policy level, not in this helper —
--    this returns true if the user holds the verifier role at all.
-- -----------------------------------------------------------------------------
create or replace function public.is_verifier()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.moderator_roles
     where user_id = auth.uid()
       and role in ('verifier', 'super_admin')
       and revoked_at is null
  );
$$;

-- Domain-scoped variant: returns true if the user is a verifier whose
-- scope_category matches the argument (or whose scope_category is NULL =
-- all-categories). Used by the verifier-update policy below.
create or replace function public.is_verifier_for_category(p_category text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.moderator_roles
     where user_id = auth.uid()
       and role in ('verifier', 'super_admin')
       and revoked_at is null
       and (scope_category is null or scope_category = p_category)
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. solution_details table — extension of posts where type='solution_template'.
--    All columns laid down here so subsequent PRs only add behaviour, never
--    columns (including PR 7's adopted_count stub for P3.0 to populate).
-- -----------------------------------------------------------------------------
create table public.solution_details (
  -- Identity (one row per solution_template post)
  post_id                       uuid          primary key
                                              references public.posts(id) on delete cascade,

  -- Authored content
  methodology_md                text          not null
                                              check (char_length(methodology_md) between 50 and 20000),
  materials_required            text[]        not null default '{}'::text[],

  -- Estimates (all optional; refined cost relationship enforced via CHECK)
  estimated_duration_days       integer       check (estimated_duration_days is null
                                                     or (estimated_duration_days > 0
                                                         and estimated_duration_days <= 3650)),
  estimated_cost_inr_min        integer       check (estimated_cost_inr_min is null
                                                     or (estimated_cost_inr_min >= 0
                                                         and estimated_cost_inr_min <= 1000000000)),
  estimated_cost_inr_max        integer       check (estimated_cost_inr_max is null
                                                     or (estimated_cost_inr_max >= 0
                                                         and estimated_cost_inr_max <= 1000000000)),
  estimated_volunteers_min      integer       check (estimated_volunteers_min is null
                                                     or (estimated_volunteers_min > 0
                                                         and estimated_volunteers_min <= 100000)),

  -- Cross-table inputs (validated at app layer against the enums in
  -- packages/validators/src/post-enums.ts and ./inspiration.ts)
  applicable_categories         text[]        not null default '{}'::text[],
  applicable_locality_types     text[]        not null default '{}'::text[],

  -- Provenance
  inspired_by_post_id           uuid          references public.posts(id) on delete set null,

  -- Verification state machine — mirrors SOLUTION_TEMPLATE_STATUSES in PR 0.
  -- The CHECK is duplicated by the BEFORE UPDATE trigger that enforces
  -- transitions; the CHECK alone is not sufficient because it allows
  -- arbitrary moves like draft → verified.
  status                        text          not null default 'draft'
                                              check (status in (
                                                'draft','in_review','verified','rejected','retired'
                                              )),

  -- Transition timestamps (set by enforce_solution_status_transition trigger)
  submitted_for_review_at       timestamptz,
  verified_by                   uuid          references public.profiles(id) on delete set null,
  verified_at                   timestamptz,
  verification_notes            text          check (verification_notes is null
                                                     or char_length(verification_notes) <= 500),
  rejected_at                   timestamptz,
  rejected_reason               text          check (rejected_reason is null
                                                     or char_length(rejected_reason) <= 500),

  -- Adoption stub — populated by P3.0 mission_circles when a Circle
  -- adopts this template. Included now so P3.0 can ALTER … ADD COLUMN
  -- only if the count semantics change; everyday writes are just UPDATE.
  adopted_count                 integer       not null default 0
                                              check (adopted_count >= 0),

  -- Refinement: max >= min when both set
  constraint solution_details_cost_min_max_check
    check (estimated_cost_inr_min is null
           or estimated_cost_inr_max is null
           or estimated_cost_inr_max >= estimated_cost_inr_min),

  -- Standard timestamps
  created_at                    timestamptz   not null default now(),
  updated_at                    timestamptz   not null default now()
);

comment on table public.solution_details is
  'Solution Template extension of posts (type=solution_template). One row per template. RLS: public read on status=verified; author reads own; verifiers + editorial read all + update status. Status transitions enforced by enforce_solution_status_transition trigger; legal moves draft→in_review, in_review→verified|rejected, verified→retired.';

comment on column public.solution_details.adopted_count is
  'Number of Mission Circles that have adopted this template. Populated by P3.0; default 0 until then.';

-- -----------------------------------------------------------------------------
-- 4. Indexes for the directory + detail queries (PR 2) and verifier queue (PR 4).
-- -----------------------------------------------------------------------------
create index solution_details_status_idx
  on public.solution_details(status);

create index solution_details_inspired_by_idx
  on public.solution_details(inspired_by_post_id)
  where inspired_by_post_id is not null;

create index solution_details_applicable_categories_idx
  on public.solution_details using gin(applicable_categories);

create index solution_details_applicable_locality_types_idx
  on public.solution_details using gin(applicable_locality_types);

create index solution_details_verified_recent_idx
  on public.solution_details(verified_at desc nulls last)
  where status = 'verified';

create index solution_details_submitted_for_review_idx
  on public.solution_details(submitted_for_review_at asc)
  where status = 'in_review';

-- -----------------------------------------------------------------------------
-- 5. Status-transition trigger. Mirrors canTransitionStatus() in PR 0.
--    Legal pairs (any other move raises 23514 = check_violation):
--      draft     → in_review
--      in_review → verified
--      in_review → rejected
--      verified  → retired
--    Also auto-stamps the transition timestamp for the new state.
--    verified_by / verification_notes / rejected_reason are set by the
--    caller (application layer); this trigger only handles timing.
-- -----------------------------------------------------------------------------
create or replace function public.enforce_solution_status_transition()
returns trigger
language plpgsql as $$
begin
  -- No-op when status isn't changing (allows updates to other columns).
  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status = 'draft' and new.status = 'in_review' then
    new.submitted_for_review_at := coalesce(new.submitted_for_review_at, now());
    return new;
  end if;

  if old.status = 'in_review' and new.status = 'verified' then
    new.verified_at := coalesce(new.verified_at, now());
    return new;
  end if;

  if old.status = 'in_review' and new.status = 'rejected' then
    new.rejected_at := coalesce(new.rejected_at, now());
    return new;
  end if;

  if old.status = 'verified' and new.status = 'retired' then
    return new;
  end if;

  raise exception 'invalid solution_details status transition: % → %', old.status, new.status
    using errcode = '23514';
end;
$$;

drop trigger if exists enforce_solution_status_transition_trg on public.solution_details;
create trigger enforce_solution_status_transition_trg
  before update of status on public.solution_details
  for each row
  execute function public.enforce_solution_status_transition();

-- Standard updated_at bump on any column change.
create or replace function public.solution_details_touch_updated_at()
returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists solution_details_touch_updated_at_trg on public.solution_details;
create trigger solution_details_touch_updated_at_trg
  before update on public.solution_details
  for each row
  execute function public.solution_details_touch_updated_at();

-- -----------------------------------------------------------------------------
-- 6. RLS — public read for verified; author reads own; verifiers + editorial
--          read all and update status.
-- -----------------------------------------------------------------------------
alter table public.solution_details enable row level security;

-- SELECT: public can read only verified rows.
drop policy if exists solution_details_select_public on public.solution_details;
create policy solution_details_select_public on public.solution_details
  for select
  using (status = 'verified');

-- SELECT: author of the parent post can read own (any status).
drop policy if exists solution_details_select_author on public.solution_details;
create policy solution_details_select_author on public.solution_details
  for select to authenticated
  using (
    exists (
      select 1 from public.posts
       where posts.id = solution_details.post_id
         and posts.author_id = auth.uid()
    )
  );

-- SELECT: verifiers + editorial read all (any status).
drop policy if exists solution_details_select_reviewer on public.solution_details;
create policy solution_details_select_reviewer on public.solution_details
  for select to authenticated
  using (
    public.is_verifier()
    or public.is_content_admin()
    or public.is_editorial()
  );

-- INSERT: author of the parent post (must be a solution_template). Initial
-- status enforced to 'draft' so transitions go through the trigger.
drop policy if exists solution_details_insert_author on public.solution_details;
create policy solution_details_insert_author on public.solution_details
  for insert to authenticated
  with check (
    status = 'draft'
    and exists (
      select 1 from public.posts
       where posts.id = solution_details.post_id
         and posts.type = 'solution_template'
         and posts.author_id = auth.uid()
    )
  );

-- UPDATE: author can update own draft (the trigger blocks any
-- non-draft → other-than-in_review transition). After submitting for
-- review, the row becomes effectively read-only for the author until
-- a reviewer acts.
drop policy if exists solution_details_update_author on public.solution_details;
create policy solution_details_update_author on public.solution_details
  for update to authenticated
  using (
    status = 'draft'
    and exists (
      select 1 from public.posts
       where posts.id = solution_details.post_id
         and posts.author_id = auth.uid()
    )
  )
  with check (
    -- The author may flip status only to in_review (submit for review).
    -- Any other status change is rejected by the trigger anyway.
    status in ('draft','in_review')
    and exists (
      select 1 from public.posts
       where posts.id = solution_details.post_id
         and posts.author_id = auth.uid()
    )
  );

-- UPDATE: verifier (in scope) or editorial can move in_review → verified/rejected.
-- The is_verifier_for_category check is best-effort: it allows the policy when
-- the verifier covers ANY of the row's applicable_categories. NULL scope_category
-- (all-categories) always passes.
drop policy if exists solution_details_update_reviewer on public.solution_details;
create policy solution_details_update_reviewer on public.solution_details
  for update to authenticated
  using (
    public.is_content_admin()
    or public.is_editorial()
    or exists (
      select 1
        from public.moderator_roles mr
       where mr.user_id = auth.uid()
         and mr.role in ('verifier','super_admin')
         and mr.revoked_at is null
         and (
           mr.scope_category is null
           or mr.scope_category = any(solution_details.applicable_categories)
         )
    )
  )
  with check (
    public.is_content_admin()
    or public.is_editorial()
    or exists (
      select 1
        from public.moderator_roles mr
       where mr.user_id = auth.uid()
         and mr.role in ('verifier','super_admin')
         and mr.revoked_at is null
         and (
           mr.scope_category is null
           or mr.scope_category = any(solution_details.applicable_categories)
         )
    )
  );

-- No DELETE policy: rows are retained (status='retired' is the terminal
-- "soft delete" state). Hard deletes happen only via service-role.

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
