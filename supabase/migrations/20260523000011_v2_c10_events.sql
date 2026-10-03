-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 10 · Events
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: events (extended v2), event_rsvps (RENAME ← events_rsvps)
-- =============================================================================

-- HR7 clean-slate: drop P1 events (missing host_type, extended v2 columns).
-- CASCADE also drops events_rsvps (P1 table — v2 uses event_rsvps instead).
drop table if exists public.events cascade;

-- ---------------------------------------------------------------------------
-- events (extended v2)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id                    uuid    primary key default gen_random_uuid(),
  slug                  text    not null unique,
  title                 text    not null,
  description_md        text,
  kind                  text    not null default 'community'
                        check (kind in (
                          'community', 'town_hall', 'cleanup', 'fundraiser',
                          'awareness', 'training', 'other'
                        )),
  host_id               uuid    not null,
  host_type             text    not null default 'profile'
                        check (host_type in ('profile', 'action_circle', 'local_circle', 'stakeholder')),
  locality_id           uuid,
  meeting_place_id      uuid    references public.meeting_places (id) on delete set null,
  online_meeting_url    text,
  starts_at             timestamptz not null,
  ends_at               timestamptz,
  all_day               boolean not null default false,
  timezone              text    not null default 'Asia/Kolkata',
  visibility            text    not null default 'public'
                        check (visibility in ('public', 'unlisted', 'private')),
  status                text    not null default 'scheduled'
                        check (status in ('scheduled', 'cancelled', 'completed', 'postponed')),
  max_attendees         integer,
  rsvp_count            integer not null default 0,
  linked_entity_type    text,
  linked_entity_id      uuid,
  cover_bucket          text,
  cover_key             text,
  cover_visibility      text    check (cover_visibility in ('public', 'private', 'pii')),
  registration_required boolean not null default false,
  lat                   numeric(9, 6),
  lng                   numeric(9, 6),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists events_host_idx on public.events (host_id, host_type);
create index if not exists events_locality_idx on public.events (locality_id);
create index if not exists events_starts_at_idx on public.events (starts_at);
create index if not exists events_status_idx on public.events (status, visibility);

create trigger set_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

alter table public.events enable row level security;

create policy "events_select" on public.events
  for select using (
    (visibility = 'public' and status != 'cancelled')
    or host_id = auth.uid()
    or public.can_moderate()
  );

create policy "events_insert" on public.events
  for insert with check (
    host_id = auth.uid()
    and auth.uid() is not null
  );

create policy "events_update" on public.events
  for update using (
    host_id = auth.uid()
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- event_rsvps (RENAME ← events_rsvps)
-- ---------------------------------------------------------------------------
create table if not exists public.event_rsvps (
  id            uuid  primary key default gen_random_uuid(),
  event_id      uuid  not null references public.events (id) on delete cascade,
  profile_id    uuid  not null,
  status        text  not null default 'attending'
                check (status in ('attending', 'maybe', 'declined')),
  note          text,
  responded_at  timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists event_rsvps_unique_idx
  on public.event_rsvps (event_id, profile_id);

create index if not exists event_rsvps_event_idx on public.event_rsvps (event_id);
create index if not exists event_rsvps_profile_idx on public.event_rsvps (profile_id);

create trigger set_event_rsvps_updated_at
  before update on public.event_rsvps
  for each row execute function public.set_updated_at();

alter table public.event_rsvps enable row level security;

create policy "event_rsvps_select" on public.event_rsvps
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.events e
      where e.id = event_id and e.host_id = auth.uid()
    )
    or public.can_moderate()
  );

create policy "event_rsvps_insert" on public.event_rsvps
  for insert with check (
    profile_id = auth.uid()
    and auth.uid() is not null
  );

create policy "event_rsvps_update" on public.event_rsvps
  for update using (profile_id = auth.uid());

create policy "event_rsvps_delete" on public.event_rsvps
  for delete using (profile_id = auth.uid());
