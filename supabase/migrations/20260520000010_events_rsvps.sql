-- =============================================================================
-- P2.21 (PR 2): events_rsvps — who is attending an event.
-- Branch: p2.21/events-rsvps
-- Slot:   20260520000010
-- Apply to: SevaPremi-Test first (auto-on-merge), then SevaPremi-Live
--           (workflow_dispatch, gated on supabase-live Environment).
-- Plan:   .claude/plans/p2.21-events.md
--
-- RSVP model: a row's existence means "this user is attending this event".
-- Un-RSVP is a DELETE. There is no status column — going / interested /
-- waitlist can be added later (no UI has shipped, so no compat concern).
--
-- Hard rules satisfied:
--   1.  RLS-first. Negative tests in
--       packages/db/src/__tests__/rls-events-rsvps.test.ts, same PR.
--   7.  One table + its RLS per PR.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. events_rsvps table
-- -----------------------------------------------------------------------------
create table public.events_rsvps (
  event_id    uuid          not null references public.events(id) on delete cascade,
  user_id     uuid          not null references public.profiles(id) on delete cascade,
  created_at  timestamptz   not null default now(),

  primary key (event_id, user_id)
);

-- The PK (event_id, user_id) already serves event-scoped reads (RSVP count,
-- "did user X RSVP"). This index serves the user-scoped read — "events I've
-- RSVP'd to".
create index idx_events_rsvps_user on public.events_rsvps (user_id);

-- -----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY
-- -----------------------------------------------------------------------------
alter table public.events_rsvps enable row level security;

-- ── SELECT ────────────────────────────────────────────────────────────────
-- An RSVP row is visible if: it is yours; you are editorial; or you can see
-- the event it belongs to (public events are world-readable, so their RSVP
-- counts are too; a members_only event's RSVPs stay limited to its host).
-- No `to` clause — anon may read RSVPs of public events.
create policy events_rsvps_select on public.events_rsvps
  for select
  using (
    user_id = auth.uid()
    or public.is_editorial()
    or exists (
      select 1 from public.events e
       where e.id = event_id
         and (e.visibility = 'public' or e.host_id = auth.uid())
    )
  );

-- ── INSERT ────────────────────────────────────────────────────────────────
-- You RSVP yourself, only to an event you can see, and only while it is still
-- 'scheduled' (no RSVP-ing a cancelled or completed event).
create policy events_rsvps_insert_self on public.events_rsvps
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.events e
       where e.id = event_id
         and e.status = 'scheduled'
         and (
           e.visibility = 'public'
           or e.host_id = auth.uid()
           or public.is_editorial()
         )
    )
  );

-- ── DELETE ────────────────────────────────────────────────────────────────
-- Un-RSVP your own row; editorial may remove any.
create policy events_rsvps_delete on public.events_rsvps
  for delete to authenticated
  using (user_id = auth.uid() or public.is_editorial());

-- No UPDATE policy — RSVP rows are immutable (presence model).

-- -----------------------------------------------------------------------------
-- 3. GRANTS — explicit and minimal. RLS above is the real gate.
-- -----------------------------------------------------------------------------
grant select on public.events_rsvps to anon;
grant select, insert, delete on public.events_rsvps to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
