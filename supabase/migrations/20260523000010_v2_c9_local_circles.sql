-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 9 · Local Circles
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: local_circles, local_circle_members, local_circle_meetups,
--         local_circle_meetup_rsvps, meeting_places
-- PII: meeting_places.address — redact in _safe view
-- =============================================================================

-- ---------------------------------------------------------------------------
-- meeting_places (create first; referenced by local_circles)
-- PII: address column (HR10)
-- ---------------------------------------------------------------------------
create table if not exists public.meeting_places (
  id           uuid    primary key default gen_random_uuid(),
  name         text    not null,
  address      text,   -- PII: precise address
  locality_id  uuid,
  lat          numeric(9, 6),
  lng          numeric(9, 6),
  capacity     integer,
  amenities    text[]  not null default '{}',
  added_by     uuid    not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists meeting_places_locality_idx
  on public.meeting_places (locality_id);

create trigger set_meeting_places_updated_at
  before update on public.meeting_places
  for each row execute function public.set_updated_at();

alter table public.meeting_places enable row level security;

-- Public can see name/capacity; address is PII → _safe view
create policy "meeting_places_select" on public.meeting_places
  for select using (true);

create policy "meeting_places_insert" on public.meeting_places
  for insert with check (
    added_by = auth.uid()
    and auth.uid() is not null
  );

create policy "meeting_places_update" on public.meeting_places
  for update using (
    added_by = auth.uid()
    or public.can_moderate()
  );

-- _safe view: redact address (PII per HR10)
create or replace view public.meeting_places_safe
  with (security_invoker = true)
as
  select
    id, name,
    public.redact_full_address(address) as address,
    locality_id, lat, lng, capacity, amenities,
    added_by, created_at, updated_at
  from public.meeting_places;

-- ---------------------------------------------------------------------------
-- local_circles
-- ---------------------------------------------------------------------------
create table if not exists public.local_circles (
  id                    uuid    primary key default gen_random_uuid(),
  slug                  text    not null unique,
  name                  text    not null,
  description_md        text,
  locality_id           uuid    not null,
  meeting_place_id      uuid    references public.meeting_places (id) on delete set null,
  cover_bucket          text,
  cover_key             text,
  cover_visibility      text    check (cover_visibility in ('public', 'private', 'pii')),
  membership_fee_yearly integer not null default 365,
  is_active             boolean not null default true,
  member_count          integer not null default 0,
  created_by            uuid    not null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists local_circles_locality_idx
  on public.local_circles (locality_id);

create trigger set_local_circles_updated_at
  before update on public.local_circles
  for each row execute function public.set_updated_at();

alter table public.local_circles enable row level security;

-- Local circles are always public
create policy "local_circles_select" on public.local_circles
  for select using (is_active = true);

create policy "local_circles_insert" on public.local_circles
  for insert with check (
    created_by = auth.uid()
    and auth.uid() is not null
  );

-- local_circles_update references local_circle_members which is created below;
-- deferred to after that table exists.

-- ---------------------------------------------------------------------------
-- local_circle_members
-- ---------------------------------------------------------------------------
create table if not exists public.local_circle_members (
  circle_id            uuid    not null references public.local_circles (id) on delete cascade,
  profile_id           uuid    not null,
  role                 text    not null default 'member'
                       check (role in ('organiser', 'member')),
  membership_year      integer not null,
  paid_at              timestamptz,
  razorpay_payment_id  text,
  joined_at            timestamptz not null default now(),
  left_at              timestamptz,
  primary key (circle_id, profile_id)
);

create index if not exists local_circle_members_year_idx
  on public.local_circle_members (circle_id, membership_year);

alter table public.local_circle_members enable row level security;

create policy "local_circle_members_select" on public.local_circle_members
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.local_circles lc
      where lc.id = circle_id and lc.is_active = true
    )
  );

create policy "local_circle_members_insert" on public.local_circle_members
  for insert with check (
    profile_id = auth.uid()
    and auth.uid() is not null
  );

create policy "local_circle_members_update" on public.local_circle_members
  for update using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.local_circle_members m2
      where m2.circle_id = circle_id
        and m2.profile_id = auth.uid()
        and m2.role = 'organiser'
    )
    or public.can_moderate()
  );

-- Deferred local_circles policy (references local_circle_members, now created above).
create policy "local_circles_update" on public.local_circles
  for update using (
    created_by = auth.uid()
    or exists (
      select 1 from public.local_circle_members m
      where m.circle_id = id
        and m.profile_id = auth.uid()
        and m.role = 'organiser'
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- local_circle_meetups
-- ---------------------------------------------------------------------------
create table if not exists public.local_circle_meetups (
  id                uuid  primary key default gen_random_uuid(),
  circle_id         uuid  not null references public.local_circles (id) on delete cascade,
  title             text  not null,
  description_md    text,
  meeting_place_id  uuid  references public.meeting_places (id) on delete set null,
  scheduled_at      timestamptz not null,
  duration_minutes  integer not null default 60,
  agenda            text,
  minutes_md        text,
  status            text  not null default 'scheduled'
                    check (status in ('scheduled', 'cancelled', 'completed')),
  created_by        uuid  not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists local_circle_meetups_circle_date_idx
  on public.local_circle_meetups (circle_id, scheduled_at);

create trigger set_local_circle_meetups_updated_at
  before update on public.local_circle_meetups
  for each row execute function public.set_updated_at();

alter table public.local_circle_meetups enable row level security;

create policy "local_circle_meetups_select" on public.local_circle_meetups
  for select using (
    exists (
      select 1 from public.local_circles lc
      where lc.id = circle_id and lc.is_active = true
    )
  );

create policy "local_circle_meetups_insert" on public.local_circle_meetups
  for insert with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.local_circle_members m
      where m.circle_id = circle_id
        and m.profile_id = auth.uid()
        and m.role = 'organiser'
    )
  );

create policy "local_circle_meetups_update" on public.local_circle_meetups
  for update using (
    created_by = auth.uid()
    or exists (
      select 1 from public.local_circle_members m
      where m.circle_id = circle_id
        and m.profile_id = auth.uid()
        and m.role = 'organiser'
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- local_circle_meetup_rsvps
-- ---------------------------------------------------------------------------
create table if not exists public.local_circle_meetup_rsvps (
  meetup_id     uuid  not null references public.local_circle_meetups (id) on delete cascade,
  profile_id    uuid  not null,
  status        text  not null default 'attending'
                check (status in ('attending', 'maybe', 'declined')),
  responded_at  timestamptz not null default now(),
  primary key (meetup_id, profile_id)
);

alter table public.local_circle_meetup_rsvps enable row level security;

create policy "local_circle_meetup_rsvps_select" on public.local_circle_meetup_rsvps
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.local_circle_meetups m
      join public.local_circles lc on lc.id = m.circle_id
      where m.id = meetup_id and lc.is_active = true
    )
  );

create policy "local_circle_meetup_rsvps_insert" on public.local_circle_meetup_rsvps
  for insert with check (
    profile_id = auth.uid()
    and auth.uid() is not null
  );

create policy "local_circle_meetup_rsvps_update" on public.local_circle_meetup_rsvps
  for update using (profile_id = auth.uid());

create policy "local_circle_meetup_rsvps_delete" on public.local_circle_meetup_rsvps
  for delete using (profile_id = auth.uid());
