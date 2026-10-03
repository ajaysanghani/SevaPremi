-- =============================================================================
-- P2.21 (PR 1): events — independent meetups.
-- Branch: p2.21/events
-- Slot:   20260519000010
-- Apply to: SevaPremi-Test first (auto-on-merge), then SevaPremi-Live
--           (workflow_dispatch, gated on supabase-live Environment).
-- Plan:   .claude/plans/p2.21-events.md
--
-- An event is a meetup. It is a top-level entity, NOT a child of circles.
-- An event MAY optionally link to a circle (action_circle | local_circle),
-- but most events stand alone.
--
-- Hard rules satisfied:
--   1.  RLS-first. Negative tests in packages/db/src/__tests__/rls-events.test.ts
--       (TS-level), same PR.
--   2.  Typed end-to-end. packages/validators/src/event.ts shared client/server.
--   7.  One table + its RLS + its UI per PR. events_rsvps + the /events route
--       ship in later PRs of this branch.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. events table
-- -----------------------------------------------------------------------------
create table public.events (
  id                  uuid          primary key default gen_random_uuid(),

  slug                text          not null unique
                        check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                               and char_length(slug) between 3 and 120),
  title               text          not null
                        check (char_length(title) between 3 and 200),
  description         text          check (description is null
                                           or char_length(description) <= 4000),

  locality_id         uuid          not null references public.localities(id),
  venue               text          not null
                        check (char_length(venue) between 2 and 200),

  starts_at           timestamptz   not null,
  ends_at             timestamptz,

  host_id             uuid          not null
                        references public.profiles(id) on delete restrict,

  -- Optional circle linkage. Polymorphic: two circle families exist
  -- (action_circle, local_circle) and NEITHER has a table yet, so no FK can
  -- be declared here. Referential integrity is enforced at the app layer for
  -- now; a deferred trigger replaces that once the circle tables land.
  linked_circle_type  text          check (linked_circle_type is null
                                           or linked_circle_type in
                                              ('action_circle','local_circle')),
  linked_circle_id    uuid,

  visibility          text          not null default 'public'
                        check (visibility in ('public','members_only')),
  status              text          not null default 'scheduled'
                        check (status in ('scheduled','cancelled','completed')),
  capacity            integer       check (capacity is null or capacity > 0),

  created_at          timestamptz   not null default now(),
  updated_at          timestamptz   not null default now(),

  -- A circle link is either fully set or fully absent — never half.
  constraint events_circle_link_both_or_neither
    check ((linked_circle_type is null) = (linked_circle_id is null)),
  -- An event cannot end before (or exactly when) it starts.
  constraint events_ends_after_starts
    check (ends_at is null or ends_at > starts_at)
);

-- -----------------------------------------------------------------------------
-- 2. Indexes
-- -----------------------------------------------------------------------------
-- Locality-grouped, soonest-first listing (the /events index page).
create index idx_events_locality_starts
  on public.events (locality_id, starts_at);

-- "Events I host" + host-scoped RLS lookups.
create index idx_events_host
  on public.events (host_id);

-- Upcoming-feed scans across localities.
create index idx_events_starts
  on public.events (starts_at)
  where status = 'scheduled';

-- "Events for this circle" once circle tables exist.
create index idx_events_circle
  on public.events (linked_circle_type, linked_circle_id)
  where linked_circle_id is not null;

-- -----------------------------------------------------------------------------
-- 3. updated_at trigger (reuse helper from migration 20260424000001).
-- -----------------------------------------------------------------------------
create trigger events_set_updated_at
before update on public.events
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- -----------------------------------------------------------------------------
alter table public.events enable row level security;

-- ── SELECT ────────────────────────────────────────────────────────────────
-- Public events are world-readable (incl. anon — no `to` clause). A
-- members_only event is visible only to its host and editorial until circle
-- membership exists to widen this (later PR).
create policy events_select_public on public.events
  for select
  using (
    visibility = 'public'
    or host_id = auth.uid()
    or public.is_editorial()
  );

-- ── INSERT ────────────────────────────────────────────────────────────────
-- Any authenticated user may host an event. host_id must be the caller and a
-- new event always starts 'scheduled'.
create policy events_insert_host on public.events
  for insert to authenticated
  with check (
    host_id = auth.uid()
    and status = 'scheduled'
  );

-- ── UPDATE ────────────────────────────────────────────────────────────────
-- Host or editorial. WITH CHECK runs on the post-update row: a host can only
-- leave host_id as themselves (so they cannot hand the event to another
-- user), while editorial may reassign it.
create policy events_update_host on public.events
  for update to authenticated
  using (host_id = auth.uid() or public.is_editorial())
  with check (host_id = auth.uid() or public.is_editorial());

-- ── DELETE ────────────────────────────────────────────────────────────────
-- Host or editorial. (Cancelling sets status='cancelled'; DELETE is the hard
-- removal path.)
create policy events_delete_host on public.events
  for delete to authenticated
  using (host_id = auth.uid() or public.is_editorial());

-- -----------------------------------------------------------------------------
-- 5. GRANTS — explicit and minimal. RLS above is the real gate.
-- -----------------------------------------------------------------------------
grant select on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
