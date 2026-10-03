-- =============================================================================
-- P1.7.3: feature_requests + votes + comments tables, trigger, indexes, RLS
-- Branch: claude/p1.7.3-feature-requests
-- Slot: 20260427000010
-- Apply to: SevaPremi-Test first, then SevaPremi-Live
-- =============================================================================

-- ---------------------------------------------------------------------------
-- feature_requests  (one row per user-submitted idea)
-- ---------------------------------------------------------------------------
create table public.feature_requests (
  id             uuid        primary key default gen_random_uuid(),
  title          text        not null
                   check (char_length(title) between 3 and 120),
  body           text        not null
                   check (char_length(body) between 10 and 4000),
  locale         text        not null default 'en',
  requester_id   uuid        references public.profiles(id) on delete set null,
  status         text        not null default 'new'
                   check (status in ('new','triaged','planned','shipped','declined')),
  vote_count     int         not null default 0,
  owner_user_id  uuid        references public.profiles(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- feature_request_votes  (composite PK prevents double-voting)
-- ---------------------------------------------------------------------------
create table public.feature_request_votes (
  feature_request_id uuid        not null
    references public.feature_requests(id) on delete cascade,
  user_id            uuid        not null
    references public.profiles(id) on delete cascade,
  created_at         timestamptz not null default now(),
  primary key (feature_request_id, user_id)
);

-- ---------------------------------------------------------------------------
-- feature_request_comments  (flat, one reply level deferred to P2)
-- ---------------------------------------------------------------------------
create table public.feature_request_comments (
  id                 uuid        primary key default gen_random_uuid(),
  feature_request_id uuid        not null
    references public.feature_requests(id) on delete cascade,
  author_id          uuid        not null
    references public.profiles(id) on delete cascade,
  body               text        not null
                       check (char_length(body) between 1 and 2000),
  moderation_status  text        not null default 'visible'
                       check (moderation_status in ('visible','hidden','removed')),
  created_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- TRIGGER: keep feature_requests.vote_count in sync on INSERT / DELETE
-- ---------------------------------------------------------------------------
create or replace function public.sync_feature_request_vote_count()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.feature_requests
       set vote_count = vote_count + 1
     where id = new.feature_request_id;
  elsif (tg_op = 'DELETE') then
    update public.feature_requests
       set vote_count = greatest(vote_count - 1, 0)
     where id = old.feature_request_id;
  end if;
  return null;
end;
$$;

create trigger feature_request_votes_sync_count
  after insert or delete on public.feature_request_votes
  for each row execute function public.sync_feature_request_vote_count();

-- updated_at (reuses set_updated_at created in migration 000001)
create trigger feature_requests_set_updated_at
  before update on public.feature_requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------
create index feature_requests_status_idx
  on public.feature_requests (status);

create index feature_requests_votes_idx
  on public.feature_requests (vote_count desc);

create index feature_requests_created_idx
  on public.feature_requests (created_at desc);

create index feature_request_comments_fr_idx
  on public.feature_request_comments (feature_request_id, created_at);

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

alter table public.feature_requests         enable row level security;
alter table public.feature_request_votes    enable row level security;
alter table public.feature_request_comments enable row level security;

-- ── feature_requests ────────────────────────────────────────────────────────

-- Everyone (anon + authenticated) can read all requests
create policy fr_select_public on public.feature_requests
  for select
  using (true);

-- Authenticated users can insert their own requests only
create policy fr_insert_auth on public.feature_requests
  for insert to authenticated
  with check (requester_id = auth.uid());

-- Only editorial / content_admin may change status or owner
create policy fr_update_editorial on public.feature_requests
  for update to authenticated
  using  (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

-- Only editorial / content_admin may delete
create policy fr_delete_editorial on public.feature_requests
  for delete to authenticated
  using (public.is_editorial() or public.is_content_admin());

-- ── feature_request_votes ───────────────────────────────────────────────────

create policy frv_select_public on public.feature_request_votes
  for select
  using (true);

-- Authenticated users can cast their own vote
create policy frv_insert_auth on public.feature_request_votes
  for insert to authenticated
  with check (user_id = auth.uid());

-- Authenticated users can retract their own vote
create policy frv_delete_own on public.feature_request_votes
  for delete to authenticated
  using (user_id = auth.uid());

-- ── feature_request_comments ────────────────────────────────────────────────

-- Public sees visible comments; authors see their own regardless of status
create policy frc_select_public on public.feature_request_comments
  for select
  using (moderation_status = 'visible' or author_id = auth.uid());

-- Authenticated users can post their own comments
create policy frc_insert_auth on public.feature_request_comments
  for insert to authenticated
  with check (author_id = auth.uid());

-- Authors can edit their own comment body within 15 minutes of posting
create policy frc_update_author on public.feature_request_comments
  for update to authenticated
  using  (author_id = auth.uid() and created_at > now() - interval '15 minutes')
  with check (author_id = auth.uid());

-- Editorial can set moderation_status (soft removal — no hard delete)
create policy frc_update_editorial on public.feature_request_comments
  for update to authenticated
  using  (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

-- No DELETE policy for comments: editorial uses moderation_status='removed'.
-- Service-role (seeds) bypasses RLS by design.
-- Agent identity has no INSERT/UPDATE/DELETE on domain tables — enforced by
-- the absence of any policy granting those operations to the agent role.
