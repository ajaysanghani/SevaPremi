-- =============================================================================
-- P2.0: foundations — reactions overhaul + idea + inspiration +
--                     post_verifications + locality_digest_subscribers +
--                     crisis_events + ai_suggestions (shell) +
--                     editorial_inbox + story_to_vastra_clickthroughs
--
-- Branch: p2/foundations
-- Slot:   20260428000010
-- Apply to: SevaPremi-Test first, then SevaPremi-Live.
--
-- Plan: .claude/plans/p2.0-foundations.md  §3, §4.
-- Hard rule 7 carve-out: PR 1 is the schema-only PR; later PRs are
-- one-table+RLS+UI each.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. REACTIONS OVERHAUL
--    drop up/down counters, add verify_count, swap kind CHECK,
--    backfill up → like, delete down.
-- ---------------------------------------------------------------------------

-- 1a. Migrate existing reaction data BEFORE constraints / triggers change.
--     Move 'up' → 'like' (skip conflicts: user already liked the same post).
insert into public.post_reactions (post_id, user_id, kind, created_at)
  select post_id, user_id, 'like', created_at
  from public.post_reactions
  where kind = 'up'
on conflict (post_id, user_id, kind) do nothing;

-- 1b. Delete remaining up rows.
delete from public.post_reactions where kind = 'up';

-- 1c. Delete down rows (no destination — civil disagreement out of scope).
delete from public.post_reactions where kind = 'down';

-- 1d. Drop the existing trigger (it references up_count / down_count we are
--     about to delete).
drop trigger if exists post_reactions_maintain_counts on public.post_reactions;

-- 1e. Swap the kind CHECK constraint.
--     Original constraint name is auto-generated as post_reactions_kind_check.
alter table public.post_reactions
  drop constraint if exists post_reactions_kind_check;
alter table public.post_reactions
  add constraint post_reactions_kind_check
  check (kind in ('like','verify','save','share'));

-- 1f. posts column changes.
alter table public.posts drop column if exists up_count;
alter table public.posts drop column if exists down_count;
alter table public.posts
  add column if not exists verify_count int not null default 0;

-- 1g. Replace the counter-maintenance function.
--     share_count is driven by post_share_events; share reactions are
--     bookkeeping only and do NOT increment share_count here.
create or replace function public.maintain_reaction_counts()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_post_id uuid;
  v_kind    text;
  v_delta   int;
begin
  if tg_op = 'INSERT' then
    v_post_id := new.post_id; v_kind := new.kind; v_delta := 1;
  elsif tg_op = 'DELETE' then
    v_post_id := old.post_id; v_kind := old.kind; v_delta := -1;
  else
    return new;
  end if;

  case v_kind
    when 'like'   then update posts set like_count   = like_count   + v_delta where id = v_post_id;
    when 'verify' then update posts set verify_count = verify_count + v_delta where id = v_post_id;
    when 'save'   then update posts set save_count   = save_count   + v_delta where id = v_post_id;
    -- share: bookkeeping reaction only; share_count owned by post_share_events.
    else null;
  end case;

  return coalesce(new, old);
end;
$$;

-- 1h. Recreate the trigger.
create trigger post_reactions_maintain_counts
after insert or delete on public.post_reactions
for each row execute function public.maintain_reaction_counts();

-- ---------------------------------------------------------------------------
-- 2. EXTEND posts.type to allow 'inspiration'
--    ('idea' was already in the original CHECK list.)
-- ---------------------------------------------------------------------------
alter table public.posts drop constraint if exists posts_type_check;
alter table public.posts
  add constraint posts_type_check
  check (type in ('problem','solution','idea','inspiration','story'));

-- ---------------------------------------------------------------------------
-- 3. idea_details — sidecar for posts.type='idea'
-- ---------------------------------------------------------------------------
create table public.idea_details (
  post_id           uuid primary key references public.posts(id) on delete cascade,
  parent_problem_id uuid not null references public.posts(id) on delete cascade,
  summary_md        text not null
                    check (char_length(summary_md) between 10 and 4000)
);

create index idea_details_parent_idx
  on public.idea_details (parent_problem_id);

-- enforce parent post is type='problem' and child post is type='idea'
create or replace function public.idea_details_enforce_post_type()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_child_type  text;
  v_parent_type text;
begin
  select type into v_child_type from posts where id = new.post_id;
  if v_child_type is null then
    raise exception 'post % not found', new.post_id;
  end if;
  if v_child_type <> 'idea' then
    raise exception 'idea_details only accepts posts of type=idea (got %)', v_child_type;
  end if;

  select type into v_parent_type from posts where id = new.parent_problem_id;
  if v_parent_type is null then
    raise exception 'parent post % not found', new.parent_problem_id;
  end if;
  if v_parent_type <> 'problem' then
    raise exception 'idea_details.parent_problem_id must point to type=problem (got %)', v_parent_type;
  end if;

  return new;
end;
$$;

create trigger idea_details_enforce_post_type_trigger
before insert or update on public.idea_details
for each row execute function public.idea_details_enforce_post_type();

-- ---------------------------------------------------------------------------
-- 4. inspiration_details — sidecar for posts.type='inspiration'
-- ---------------------------------------------------------------------------
create table public.inspiration_details (
  post_id                       uuid primary key references public.posts(id) on delete cascade,
  source_url                    text not null,
  source_platform               text not null
                                check (source_platform in
                                  ('youtube','x','news','blog','facebook','instagram','tiktok','other')),
  source_creator_handle         text,
  source_language               text,
  source_thumbnail_url          text,
  applicable_categories         text[] not null default '{}',
  applicable_locality_types     text[] not null default '{}',
  inspires_solution_template_id uuid references public.posts(id),
  verification_status           text not null default 'in_review'
                                check (verification_status in ('draft','in_review','verified','rejected')),
  verified_by                   uuid references public.profiles(id),
  verified_at                   timestamptz
);

create index inspiration_verification_idx
  on public.inspiration_details (verification_status, verified_at desc);

-- enforce child post type='inspiration'
create or replace function public.inspiration_details_enforce_post_type()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_child_type text;
begin
  select type into v_child_type from posts where id = new.post_id;
  if v_child_type is null then
    raise exception 'post % not found', new.post_id;
  end if;
  if v_child_type <> 'inspiration' then
    raise exception 'inspiration_details only accepts posts of type=inspiration (got %)', v_child_type;
  end if;
  return new;
end;
$$;

create trigger inspiration_details_enforce_post_type_trigger
before insert or update on public.inspiration_details
for each row execute function public.inspiration_details_enforce_post_type();

-- ---------------------------------------------------------------------------
-- 5. post_verifications — evidence-bearing verifies
-- ---------------------------------------------------------------------------
create table public.post_verifications (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  photo_url  text,
  note       text check (note is null or char_length(note) between 1 and 500),
  geo_lat    numeric(9,6),
  geo_lng    numeric(9,6),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index post_verifications_post_idx
  on public.post_verifications (post_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 6. locality_digest_subscribers — free tier (Razorpay scaffold)
-- ---------------------------------------------------------------------------
create table public.locality_digest_subscribers (
  id                       uuid primary key default gen_random_uuid(),
  email                    text not null,
  locality_id              uuid references public.localities(id),
  locale                   text not null default 'en',
  user_id                  uuid references public.profiles(id),
  razorpay_customer_id     text,
  razorpay_plan_id         text,                      -- 'free_v1' for now; paid in P2.5
  razorpay_subscription_id text,
  status                   text not null default 'active'
                           check (status in ('pending','active','paused','cancelled')),
  consent_marketing        boolean not null default false,
  unsubscribe_token        text not null unique
                           default encode(gen_random_bytes(16), 'hex'),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (email, locality_id)
);

create index locality_digest_subscribers_locality_idx
  on public.locality_digest_subscribers (locality_id, status);
create index locality_digest_subscribers_email_idx
  on public.locality_digest_subscribers (email);

create trigger locality_digest_subscribers_set_updated_at
before update on public.locality_digest_subscribers
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. crisis_events — Crisis Mode landing pages
-- ---------------------------------------------------------------------------
create table public.crisis_events (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique,
  title_i18n            jsonb not null default '{}',
  body_md_i18n          jsonb not null default '{}',
  helplines_jsonb       jsonb not null default '[]',
  on_shift_editor_id    uuid references public.profiles(id),
  on_shift_editor_name  text,
  declared_by           uuid not null references public.profiles(id),
  declared_at           timestamptz not null default now(),
  closed_at             timestamptz,
  off_ramp_md_i18n      jsonb not null default '{}',
  category              text not null
                        check (category in ('mental_health','public_health','child_safety',
                                            'environmental_disaster','women_safety','other')),
  locality_id           uuid references public.localities(id),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index crisis_events_open_idx
  on public.crisis_events (closed_at)
  where closed_at is null;

create trigger crisis_events_set_updated_at
before update on public.crisis_events
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. ai_suggestions — minimal shell (P1.8 owns the canonical version;
--    if it lands later it can `add column … if not exists` for extras)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_suggestions (
  id                 uuid primary key default gen_random_uuid(),
  surface            text not null,
  kind               text not null,
  payload_jsonb      jsonb not null default '{}',
  source_entity_type text,
  source_entity_id   uuid,
  status             text not null default 'pending'
                     check (status in ('pending','accepted','rejected','expired')),
  model              text,
  cost_usd           numeric(10,6),
  created_at         timestamptz not null default now(),
  decided_by         uuid references public.profiles(id),
  decided_at         timestamptz,
  decision_note      text
);

create index if not exists ai_suggestions_pending_idx
  on public.ai_suggestions (surface, status, created_at desc)
  where status = 'pending';

-- ---------------------------------------------------------------------------
-- 9. editorial_inbox — per-reviewer assignment / decision log on top of
--                       ai_suggestions
-- ---------------------------------------------------------------------------
create table public.editorial_inbox (
  id               uuid primary key default gen_random_uuid(),
  ai_suggestion_id uuid not null references public.ai_suggestions(id) on delete cascade,
  assigned_to      uuid references public.profiles(id),
  assigned_at      timestamptz,
  decision         text
                   check (decision is null or decision in ('accept','reject','escalate','need_info')),
  decision_note    text,
  decided_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (ai_suggestion_id, assigned_to)
);

create index editorial_inbox_open_idx
  on public.editorial_inbox (assigned_to, decided_at)
  where decided_at is null;

create trigger editorial_inbox_set_updated_at
before update on public.editorial_inbox
for each row execute function public.set_updated_at();

-- Sync editorial_inbox.decision → ai_suggestions.status.
-- accept/reject collapse to ai_suggestions.status; escalate / need_info
-- leave the suggestion in 'pending' (a different reviewer can act later).
create or replace function public.editorial_inbox_sync_suggestion()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.decision is null then
    return new;
  end if;
  if new.decision = 'accept' then
    update public.ai_suggestions
      set status        = 'accepted',
          decided_by    = new.assigned_to,
          decided_at    = coalesce(new.decided_at, now()),
          decision_note = new.decision_note
      where id = new.ai_suggestion_id
        and status = 'pending';
  elsif new.decision = 'reject' then
    update public.ai_suggestions
      set status        = 'rejected',
          decided_by    = new.assigned_to,
          decided_at    = coalesce(new.decided_at, now()),
          decision_note = new.decision_note
      where id = new.ai_suggestion_id
        and status = 'pending';
  end if;
  return new;
end;
$$;

create trigger editorial_inbox_sync_suggestion_trigger
after insert or update of decision on public.editorial_inbox
for each row execute function public.editorial_inbox_sync_suggestion();

-- ---------------------------------------------------------------------------
-- 10. story_to_vastra_clickthroughs — referral chip tracking
-- ---------------------------------------------------------------------------
create table public.story_to_vastra_clickthroughs (
  id            uuid primary key default gen_random_uuid(),
  story_post_id uuid not null references public.posts(id) on delete cascade,
  user_id       uuid references public.profiles(id),
  visitor_hash  text,
  vastra_slug   text,
  locale        text not null default 'en',
  referrer_path text,
  created_at    timestamptz not null default now()
);

create index story_to_vastra_story_idx
  on public.story_to_vastra_clickthroughs (story_post_id, created_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

-- ---------------------------------------------------------------------------
-- idea_details — mirror parent post visibility
-- ---------------------------------------------------------------------------
alter table public.idea_details enable row level security;

create policy idea_details_select on public.idea_details
  for select
  using (
    exists (
      select 1 from posts p where p.id = idea_details.post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or auth.uid() = p.author_id
        or public.can_moderate(auth.uid(), p.id)
      )
    )
  );

create policy idea_details_insert on public.idea_details
  for insert to authenticated
  with check (
    exists (
      select 1 from posts p
      where p.id = idea_details.post_id
        and p.author_id = auth.uid()
        and p.type = 'idea'
    )
    and exists (
      select 1 from posts pp
      where pp.id = idea_details.parent_problem_id
        and pp.type = 'problem'
        and pp.visibility = 'public'
        and pp.moderation_status in ('visible','under_review')
    )
  );

create policy idea_details_update on public.idea_details
  for update to authenticated
  using (
    exists (
      select 1 from posts p
      where p.id = idea_details.post_id and p.author_id = auth.uid()
    )
    or public.can_moderate(auth.uid(), idea_details.post_id)
  );

-- ---------------------------------------------------------------------------
-- inspiration_details — public read only when verified
-- ---------------------------------------------------------------------------
alter table public.inspiration_details enable row level security;

create policy inspiration_details_select on public.inspiration_details
  for select
  using (
    inspiration_details.verification_status = 'verified'
    or exists (
      select 1 from posts p
      where p.id = inspiration_details.post_id
        and (auth.uid() = p.author_id or public.can_moderate(auth.uid(), p.id))
    )
  );

create policy inspiration_details_insert on public.inspiration_details
  for insert to authenticated
  with check (
    exists (
      select 1 from posts p
      where p.id = inspiration_details.post_id
        and p.author_id = auth.uid()
        and p.type = 'inspiration'
    )
  );

-- author may only update while still in draft or in_review;
-- editorial may always update (verifier flow).
create policy inspiration_details_update_author on public.inspiration_details
  for update to authenticated
  using (
    exists (
      select 1 from posts p
      where p.id = inspiration_details.post_id and p.author_id = auth.uid()
    )
    and inspiration_details.verification_status in ('draft','in_review')
  );

create policy inspiration_details_update_editorial on public.inspiration_details
  for update to authenticated
  using (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

-- ---------------------------------------------------------------------------
-- post_verifications — owner-only insert/update/delete; mirror parent visibility on read
-- ---------------------------------------------------------------------------
alter table public.post_verifications enable row level security;

create policy post_verifications_select on public.post_verifications
  for select
  using (
    exists (
      select 1 from posts p where p.id = post_verifications.post_id
      and (
        (p.visibility = 'public' and p.moderation_status in ('visible','under_review'))
        or auth.uid() = p.author_id
        or public.can_moderate(auth.uid(), p.id)
      )
    )
  );

create policy post_verifications_insert on public.post_verifications
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from posts p
      where p.id = post_verifications.post_id
        and p.visibility = 'public'
        and p.moderation_status in ('visible','under_review')
    )
  );

create policy post_verifications_update on public.post_verifications
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy post_verifications_delete on public.post_verifications
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- locality_digest_subscribers — owner OR editorial on read; owner update
-- ---------------------------------------------------------------------------
alter table public.locality_digest_subscribers enable row level security;

create policy lds_select on public.locality_digest_subscribers
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_editorial()
    or public.is_content_admin()
  );

-- Direct authenticated insert: only when binding to one's own user_id.
-- Anonymous signups go via server action with the service role + email
-- confirmation token (no anon insert policy on this table).
create policy lds_insert_auth on public.locality_digest_subscribers
  for insert to authenticated
  with check (user_id = auth.uid() or user_id is null);

create policy lds_update_owner on public.locality_digest_subscribers
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy lds_update_editorial on public.locality_digest_subscribers
  for update to authenticated
  using (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

create policy lds_delete_owner on public.locality_digest_subscribers
  for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- crisis_events — public read; editorial-only write
-- ---------------------------------------------------------------------------
alter table public.crisis_events enable row level security;

create policy crisis_events_select_public on public.crisis_events
  for select using (true);

create policy crisis_events_insert_editorial on public.crisis_events
  for insert to authenticated
  with check (public.is_editorial() or public.is_content_admin());

create policy crisis_events_update_editorial on public.crisis_events
  for update to authenticated
  using  (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

-- No DELETE policy (closure is via closed_at, not row removal).

-- ---------------------------------------------------------------------------
-- ai_suggestions — editorial-only read; service role / SECURITY DEFINER write
-- ---------------------------------------------------------------------------
alter table public.ai_suggestions enable row level security;

-- Idempotent: only create policies if they don't already exist (P1.8 may
-- create the canonical set; this migration must not collide).
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public'
      and tablename = 'ai_suggestions' and policyname = 'ai_suggestions_select_editorial'
  ) then
    create policy ai_suggestions_select_editorial on public.ai_suggestions
      for select to authenticated
      using (public.is_editorial() or public.is_content_admin());
  end if;

  -- Editorial may update status fields (decision tracking).
  if not exists (
    select 1 from pg_policies where schemaname = 'public'
      and tablename = 'ai_suggestions' and policyname = 'ai_suggestions_update_editorial'
  ) then
    create policy ai_suggestions_update_editorial on public.ai_suggestions
      for update to authenticated
      using (public.is_editorial() or public.is_content_admin())
      with check (public.is_editorial() or public.is_content_admin());
  end if;
end$$;

-- No INSERT policy: agent identity is the service role (writes via
-- server action with elevated context), and no INSERT policy is granted to
-- authenticated / anon users. This enforces hard rule 3.

-- ---------------------------------------------------------------------------
-- editorial_inbox — editorial-only across the board
-- ---------------------------------------------------------------------------
alter table public.editorial_inbox enable row level security;

create policy editorial_inbox_select on public.editorial_inbox
  for select to authenticated
  using (public.is_editorial() or public.is_content_admin());

create policy editorial_inbox_insert on public.editorial_inbox
  for insert to authenticated
  with check (public.is_editorial() or public.is_content_admin());

create policy editorial_inbox_update on public.editorial_inbox
  for update to authenticated
  using  (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

-- ---------------------------------------------------------------------------
-- story_to_vastra_clickthroughs — server-action insert; editorial read
-- ---------------------------------------------------------------------------
alter table public.story_to_vastra_clickthroughs enable row level security;

create policy stv_select_editorial on public.story_to_vastra_clickthroughs
  for select to authenticated
  using (public.is_editorial() or public.is_content_admin());

-- No INSERT policy: writes happen via server action with service role.
-- This avoids a public table that anonymous bots could spam.

-- =============================================================================
-- GRANTS
-- =============================================================================

grant select on public.idea_details                       to anon, authenticated;
grant insert, update on public.idea_details                to authenticated;

grant select on public.inspiration_details                 to anon, authenticated;
grant insert, update on public.inspiration_details         to authenticated;

grant select on public.post_verifications                  to anon, authenticated;
grant insert, update, delete on public.post_verifications  to authenticated;

grant select, insert, update, delete on public.locality_digest_subscribers
                                                            to authenticated;

grant select on public.crisis_events                       to anon, authenticated;
grant insert, update on public.crisis_events               to authenticated;

grant select, update on public.ai_suggestions              to authenticated;

grant select, insert, update on public.editorial_inbox     to authenticated;

grant select on public.story_to_vastra_clickthroughs       to authenticated;

-- =============================================================================
-- SEED — placeholder helpline JSON for future crisis_events authoring.
-- The four anchor numbers per blueprint-02 §7.
-- (Editorial fills helplines_jsonb per crisis; this is a reference snippet
--  you can copy/paste — kept in a comment so it does not auto-insert.)
-- =============================================================================
--   '[
--     {"name":"iCall","phone":"9152987821","hours":"Mon-Sat 8am-10pm"},
--     {"name":"AASRA","phone":"9820466726","hours":"24x7"},
--     {"name":"Childline","phone":"1098","hours":"24x7"},
--     {"name":"NCW","phone":"7827170170","hours":"24x7"}
--   ]'

-- =============================================================================
-- DONE
-- =============================================================================
