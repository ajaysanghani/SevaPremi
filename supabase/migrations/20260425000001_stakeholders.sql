-- =============================================================================
-- P1.5: stakeholders + problem_stakeholders
-- Branch: p1.5/stakeholders
-- Apply to: SevaPremi-Test first, then SevaPremi-Live
-- =============================================================================
-- Plan: .claude/plans/p1.5-stakeholders.md
-- North-star flow position: Problem → Ideas → Solution → STAKEHOLDERS → …

-- ---------------------------------------------------------------------------
-- stakeholders  (real-world entity that can help resolve a problem)
-- ---------------------------------------------------------------------------
create table public.stakeholders (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  name                text not null,
  role                text not null check (role in
                        ('govt_body','ngo','rwa','individual',
                         'media','corporate','school','other')),
  jurisdiction_scope  text not null default 'locality'
                      check (jurisdiction_scope in
                        ('pincode','ward','district','state','national','locality')),
  locality_id         uuid null references public.localities(id),
  pincode             text null check (pincode is null or pincode ~ '^\d{6}$'),
  district            text null,
  state               text null,
  contact_email       text null,
  contact_phone       text null,
  website             text null,
  description         text null,
  verified            boolean not null default false,
  verified_by         uuid null references public.profiles(id),
  verified_at         timestamptz null,
  created_by          uuid not null references public.profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint stakeholders_verified_consistency check (
    (verified = false and verified_by is null and verified_at is null)
    or (verified = true and verified_by is not null and verified_at is not null)
  ),
  constraint stakeholders_locality_scope_requires_locality check (
    jurisdiction_scope <> 'locality' or locality_id is not null
  )
);

create index stakeholders_role_verified_idx on public.stakeholders (role, verified);
create index stakeholders_locality_idx      on public.stakeholders (locality_id);
create index stakeholders_name_trgm_idx     on public.stakeholders using gin (name gin_trgm_ops);
create index stakeholders_created_by_idx    on public.stakeholders (created_by);

-- ---------------------------------------------------------------------------
-- problem_stakeholders  (join — which stakeholders matter to which problem)
-- ---------------------------------------------------------------------------
create table public.problem_stakeholders (
  post_id         uuid not null references public.posts(id) on delete cascade,
  stakeholder_id  uuid not null references public.stakeholders(id) on delete cascade,
  relevance       text not null check (relevance in ('owner','notified','follower')),
  added_by        uuid not null references public.profiles(id),
  added_at        timestamptz not null default now(),
  notified_at     timestamptz null,
  primary key (post_id, stakeholder_id, relevance)
);

create index problem_stakeholders_post_idx        on public.problem_stakeholders (post_id);
create index problem_stakeholders_stakeholder_idx on public.problem_stakeholders (stakeholder_id);

-- =============================================================================
-- FUNCTIONS
-- =============================================================================

-- is_editorial() — deterministic service-account check for editorial@sevapremi.com
-- Separate from moderator_roles to avoid scope creep in this PR.
create or replace function public.is_editorial()
returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = 'e0000000-0000-0000-0000-000000000001'::uuid;
$$;

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- ---------------------------------------------------------------------------
-- problem_stakeholders: enforce post.type = 'problem'
-- ---------------------------------------------------------------------------
create or replace function public.problem_stakeholders_enforce_post_type()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_type text;
begin
  select type into v_type from posts where id = new.post_id;
  if v_type is null then
    raise exception 'post % not found', new.post_id;
  end if;
  if v_type <> 'problem' then
    raise exception 'problem_stakeholders only accepts posts of type=problem (got %)', v_type;
  end if;
  return new;
end;
$$;

create trigger problem_stakeholders_enforce_post_type_trigger
before insert on public.problem_stakeholders
for each row execute function public.problem_stakeholders_enforce_post_type();

-- ---------------------------------------------------------------------------
-- problem_stakeholders: only `notified_at` is mutable
-- ---------------------------------------------------------------------------
create or replace function public.problem_stakeholders_lock_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.post_id        is distinct from old.post_id        then raise exception 'post_id is immutable';         end if;
  if new.stakeholder_id is distinct from old.stakeholder_id then raise exception 'stakeholder_id is immutable';  end if;
  if new.relevance      is distinct from old.relevance      then raise exception 'relevance is immutable; delete+insert to change'; end if;
  if new.added_by       is distinct from old.added_by       then raise exception 'added_by is immutable';        end if;
  if new.added_at       is distinct from old.added_at       then raise exception 'added_at is immutable';        end if;
  return new;
end;
$$;

create trigger problem_stakeholders_lock_columns_trigger
before update on public.problem_stakeholders
for each row execute function public.problem_stakeholders_lock_columns();

-- ---------------------------------------------------------------------------
-- stakeholders: stamp verified_by / verified_at when verified flips true
-- ---------------------------------------------------------------------------
create or replace function public.stakeholders_stamp_verification()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.verified = true and old.verified = false then
    new.verified_by := coalesce(new.verified_by, auth.uid());
    new.verified_at := coalesce(new.verified_at, now());
  end if;
  if tg_op = 'UPDATE' and new.verified = false and old.verified = true then
    new.verified_by := null;
    new.verified_at := null;
  end if;
  return new;
end;
$$;

create trigger stakeholders_stamp_verification_trigger
before update on public.stakeholders
for each row execute function public.stakeholders_stamp_verification();

-- ---------------------------------------------------------------------------
-- updated_at triggers (reuse set_updated_at from migration 000001)
-- ---------------------------------------------------------------------------
create trigger stakeholders_set_updated_at
before update on public.stakeholders
for each row execute function public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

-- ---------------------------------------------------------------------------
-- stakeholders
-- ---------------------------------------------------------------------------
alter table public.stakeholders enable row level security;

-- SELECT: public sees verified only; creator sees their own unverified;
-- editorial@ / content_admin sees all.
create policy stakeholders_select on public.stakeholders
  for select
  using (
    verified = true
    or auth.uid() = created_by
    or public.is_content_admin()
    or public.is_editorial()
  );

-- INSERT: authenticated, must be self, must be unverified.
create policy stakeholders_insert on public.stakeholders
  for insert to authenticated
  with check (
    auth.uid() = created_by
    and verified = false
    and verified_by is null
    and verified_at is null
  );

-- UPDATE (self): only while unverified; cannot flip verified=true.
create policy stakeholders_update_own on public.stakeholders
  for update to authenticated
  using (auth.uid() = created_by and verified = false)
  with check (
    auth.uid() = created_by
    and verified = false
    and verified_by is null
    and verified_at is null
  );

-- UPDATE (admin / editorial): can do anything, including verify.
create policy stakeholders_update_admin on public.stakeholders
  for update to authenticated
  using (public.is_content_admin() or public.is_editorial())
  with check (public.is_content_admin() or public.is_editorial());

-- No DELETE policy — only service_role can delete.

-- ---------------------------------------------------------------------------
-- problem_stakeholders
-- ---------------------------------------------------------------------------
alter table public.problem_stakeholders enable row level security;

-- SELECT: mirror parent post visibility — public sees links on public+visible
-- problems; post author always sees; moderators see within scope;
-- editorial/admin see all. Prevents leaking links on hidden/private posts.
create policy problem_stakeholders_select on public.problem_stakeholders
  for select
  using (
    exists (
      select 1 from posts p
      where p.id = problem_stakeholders.post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or auth.uid() = p.author_id
        or public.can_moderate(auth.uid(), p.id)
        or public.is_content_admin()
        or public.is_editorial()
      )
    )
  );

-- INSERT: authenticated, added_by = self, post must be a visible problem.
-- Non-author cannot link to private/hidden posts. Post type check is handled
-- by problem_stakeholders_enforce_post_type_trigger.
-- `owner` relevance restricted to post author OR content_admin/editorial.
-- `notified` / `follower` open to any authenticated user on visible posts.
create policy problem_stakeholders_insert on public.problem_stakeholders
  for insert to authenticated
  with check (
    auth.uid() = added_by
    and exists (
      select 1 from posts p
      where p.id = post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or p.author_id = auth.uid()
        or public.can_moderate(auth.uid(), p.id)
        or public.is_content_admin()
        or public.is_editorial()
      )
    )
    and (
      relevance in ('notified','follower')
      or (
        relevance = 'owner'
        and (
          exists (
            select 1 from posts p
            where p.id = post_id and p.author_id = auth.uid()
          )
          or public.is_content_admin()
          or public.is_editorial()
        )
      )
    )
  );

-- UPDATE: narrow — only the row creator or post author can update.
-- BEFORE UPDATE trigger further restricts mutation to `notified_at` only.
create policy problem_stakeholders_update on public.problem_stakeholders
  for update to authenticated
  using (
    auth.uid() = added_by
    or exists (
      select 1 from posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
    or public.is_content_admin()
    or public.is_editorial()
  );

-- DELETE: row creator, post author, or admin/editorial.
create policy problem_stakeholders_delete on public.problem_stakeholders
  for delete to authenticated
  using (
    auth.uid() = added_by
    or exists (
      select 1 from posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
    or public.is_content_admin()
    or public.is_editorial()
  );
