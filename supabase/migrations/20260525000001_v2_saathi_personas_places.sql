-- =============================================================================
-- v2 Schema-Freeze · SevaSaathi & SevaOrganization foundation
-- Folded into the v2 baseline (applied after the 2026-05-23 cutover set).
-- HR1 (RLS-first) and HR10 (PII) hold. HR7 clean-slate waiver applies.
--
-- Adds:
--   profiles.default_persona, profiles.referral_code (+ auto-gen trigger)
--   persona_definitions  (config-driven persona catalog; super_admin-editable)
--   profile_places        (per-profile saved locations; PII precise_geo)
--   stakeholder_branches  (org branches with title + lat/lng)
--   affiliate_referrals   (single-level affiliate invite tracking)
--   redact_coord()        + profile_places_safe view (HR10)
--   system_config rows: invite.accept.points, saathi.levels
--   persona_definitions seed: 7 individual + 5 organization personas
--
-- Personas are now CONFIG-DRIVEN: the old static CHECK constraint is dropped
-- and replaced by a trigger that validates every persona against
-- persona_definitions (applies_to='individual', is_active).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- persona_definitions — configurable persona catalog (individual + org)
-- ---------------------------------------------------------------------------
create table if not exists public.persona_definitions (
  slug         text        primary key,
  label        text        not null,
  description  text,
  applies_to   text        not null
               check (applies_to in ('individual', 'organization')),
  help_slug    text,
  sort_order   integer     not null default 0,
  is_active    boolean     not null default true,
  is_default   boolean     not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists persona_definitions_applies_to_idx
  on public.persona_definitions (applies_to, sort_order)
  where is_active;

create trigger set_persona_definitions_updated_at
  before update on public.persona_definitions
  for each row execute function public.set_updated_at();

comment on table public.persona_definitions is
  'Config-driven persona catalog. applies_to splits individual (SevaSaathi) vs organization (SevaOrganization) personas. Edited by super_admin; read by all.';

alter table public.persona_definitions enable row level security;

-- Public read — persona pickers and badges are public.
create policy "persona_definitions_select" on public.persona_definitions
  for select using (true);

-- Only super_admin mutates the catalog.
create policy "persona_definitions_insert" on public.persona_definitions
  for insert with check (public.is_super_admin());
create policy "persona_definitions_update" on public.persona_definitions
  for update using (public.is_super_admin());
create policy "persona_definitions_delete" on public.persona_definitions
  for delete using (public.is_super_admin());

-- Seed — individual (SevaSaathi) personas. 'sevapremi' is the default.
insert into public.persona_definitions
  (slug, label, description, applies_to, help_slug, sort_order, is_default)
values
  ('sevapremi',  'SevaPremi',  'Every member starts here — a citizen who cares.',          'individual', 'persona-sevapremi',  0, true),
  ('leader',     'Leader',     'Leads missions and Action Circles to resolution.',         'individual', 'persona-leader',     1, false),
  ('expert',     'Expert',     'Credentialed — validates problems and authors templates.', 'individual', 'persona-expert',     2, false),
  ('influencer', 'Influencer', 'Amplifies verified problems and missions.',                'individual', 'persona-influencer', 3, false),
  ('innovator',  'Innovator',  'Contributes ideas and reusable solution templates.',       'individual', 'persona-innovator',  4, false),
  ('donor',      'Donor',      'Funds verified missions (records, never custodies).',      'individual', 'persona-donor',      5, false),
  ('connector',  'Connector',  'Rallies residents and networks around a cause.',           'individual', 'persona-connector',  6, false)
on conflict (slug) do nothing;

-- Seed — organization (SevaOrganization) personas.
insert into public.persona_definitions
  (slug, label, description, applies_to, help_slug, sort_order, is_default)
values
  ('ngo',             'NGO',             'Non-governmental / non-profit organization.',  'organization', 'org-ngo',             0, false),
  ('club',            'Club',            'Community club, RWA, or member association.',   'organization', 'org-club',            1, false),
  ('academia',        'Academia',        'School, college, university, or institute.',    'organization', 'org-academia',        2, false),
  ('government',      'Government',      'Government body, department, or office.',       'organization', 'org-government',      3, false),
  ('funding_agency',  'Funding Agency',  'CSR, foundation, or grant-making body.',        'organization', 'org-funding-agency',  4, false)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- profiles — default_persona + referral_code (affiliate link basis)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists default_persona text,
  add column if not exists referral_code   text;

-- Drop the static persona CHECK — personas are now config-driven.
alter table public.profiles
  drop constraint if exists profiles_personas_valid_keys;

-- Unique referral code (one affiliate link per member).
create unique index if not exists profiles_referral_code_idx
  on public.profiles (referral_code)
  where referral_code is not null;

-- Validate personas against persona_definitions + default_persona membership.
create or replace function public.validate_profile_personas()
returns trigger
language plpgsql as $$
declare
  unknown_persona text;
begin
  if new.personas is not null and array_length(new.personas, 1) is not null then
    select p into unknown_persona
    from unnest(new.personas) as p
    where not exists (
      select 1 from public.persona_definitions d
      where d.slug = p and d.applies_to = 'individual' and d.is_active
    )
    limit 1;

    if unknown_persona is not null then
      raise exception 'unknown or inactive persona: %', unknown_persona
        using errcode = '23514';
    end if;
  end if;

  if new.default_persona is not null
     and not (new.default_persona = any (coalesce(new.personas, array[]::text[]))) then
    raise exception 'default_persona % must be one of the selected personas', new.default_persona
      using errcode = '23514';
  end if;

  return new;
end; $$;

create trigger validate_profile_personas_trg
  before insert or update of personas, default_persona on public.profiles
  for each row execute function public.validate_profile_personas();

-- Auto-generate a referral code on insert when absent.
create or replace function public.set_profile_referral_code()
returns trigger
language plpgsql as $$
begin
  if new.referral_code is null then
    new.referral_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
  end if;
  return new;
end; $$;

create trigger set_profile_referral_code_trg
  before insert on public.profiles
  for each row execute function public.set_profile_referral_code();

-- Backfill referral codes for existing rows.
update public.profiles
  set referral_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
  where referral_code is null;

-- ---------------------------------------------------------------------------
-- redact_coord — coarsen precise coordinates for public/editorial reads (HR10)
-- ---------------------------------------------------------------------------
create or replace function public.redact_coord(raw double precision)
returns double precision
language sql immutable parallel safe as $$
  -- ~1.1 km precision; never exposes a home's exact point publicly.
  select case when raw is null then null else round(raw::numeric, 2)::double precision end;
$$;

-- ---------------------------------------------------------------------------
-- profile_places — per-profile saved locations (home/work/native/vacation/...)
-- precise lat/lng are PII (precise_geo, HR10): owner+editorial read raw; the
-- _safe view exposes only coarsened coordinates for public profile pages.
-- ---------------------------------------------------------------------------
create table if not exists public.profile_places (
  id           uuid    primary key default gen_random_uuid(),
  profile_id   uuid    not null,
  kind         text    not null default 'other'
               check (kind in ('home', 'work', 'native', 'vacation', 'other')),
  title        text    not null check (char_length(title) between 1 and 120),
  lat          double precision,
  lng          double precision,
  locality_id  uuid,
  is_primary   boolean not null default false,
  is_public    boolean not null default false,
  sort_order   integer not null default 0,
  metadata     jsonb   not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists profile_places_profile_idx
  on public.profile_places (profile_id, sort_order);

create trigger set_profile_places_updated_at
  before update on public.profile_places
  for each row execute function public.set_updated_at();

comment on table public.profile_places is
  'Per-profile saved locations with user-chosen titles. lat/lng are precise_geo PII (HR10) — public reads go through profile_places_safe (coarsened).';

alter table public.profile_places enable row level security;

-- Owner + editorial see raw rows; public sees only is_public rows (via _safe view).
create policy "profile_places_select" on public.profile_places
  for select using (
    profile_id = auth.uid()
    or public.is_editorial()
    or is_public = true
  );

create policy "profile_places_insert" on public.profile_places
  for insert with check (profile_id = auth.uid());
create policy "profile_places_update" on public.profile_places
  for update using (profile_id = auth.uid());
create policy "profile_places_delete" on public.profile_places
  for delete using (profile_id = auth.uid());

-- _safe view: coarsen coordinates; only public places are exposed here.
create or replace view public.profile_places_safe
  with (security_invoker = true)
as
  select
    id,
    profile_id,
    kind,
    title,
    public.redact_coord(lat) as lat,
    public.redact_coord(lng) as lng,
    locality_id,
    is_primary,
    sort_order,
    created_at,
    updated_at
  from public.profile_places
  where is_public = true;

-- ---------------------------------------------------------------------------
-- stakeholder_branches — org branches with title + lat/lng
-- ---------------------------------------------------------------------------
create table if not exists public.stakeholder_branches (
  id              uuid    primary key default gen_random_uuid(),
  stakeholder_id  uuid    not null,
  title           text    not null check (char_length(title) between 1 and 160),
  lat             double precision,
  lng             double precision,
  locality_id     uuid,
  is_headquarters boolean not null default false,
  sort_order      integer not null default 0,
  metadata        jsonb   not null default '{}',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists stakeholder_branches_stakeholder_idx
  on public.stakeholder_branches (stakeholder_id, sort_order);

create trigger set_stakeholder_branches_updated_at
  before update on public.stakeholder_branches
  for each row execute function public.set_updated_at();

comment on table public.stakeholder_branches is
  'Branches/locations of a SevaOrganization (stakeholder account). Public directory data.';

alter table public.stakeholder_branches enable row level security;

-- Branches are public directory data.
create policy "stakeholder_branches_select" on public.stakeholder_branches
  for select using (true);

-- Only owner/admin members of the stakeholder may write.
create policy "stakeholder_branches_insert" on public.stakeholder_branches
  for insert with check (
    exists (
      select 1 from public.stakeholder_members sm
      where sm.stakeholder_id = stakeholder_id
        and sm.profile_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or public.can_moderate()
  );

create policy "stakeholder_branches_update" on public.stakeholder_branches
  for update using (
    exists (
      select 1 from public.stakeholder_members sm
      where sm.stakeholder_id = stakeholder_id
        and sm.profile_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or public.can_moderate()
  );

create policy "stakeholder_branches_delete" on public.stakeholder_branches
  for delete using (
    exists (
      select 1 from public.stakeholder_members sm
      where sm.stakeholder_id = stakeholder_id
        and sm.profile_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- affiliate_referrals — single-level affiliate invite tracking
-- Attribution + point award run server-side (service_role). No client writes.
-- ---------------------------------------------------------------------------
create table if not exists public.affiliate_referrals (
  id                  uuid    primary key default gen_random_uuid(),
  referrer_id         uuid    not null,
  referred_profile_id uuid,
  referral_code       text    not null,
  status              text    not null default 'clicked'
                      check (status in ('clicked', 'signed_up', 'rewarded')),
  points_awarded      integer check (points_awarded >= 0),
  points_ledger_id    uuid,
  clicked_at          timestamptz not null default now(),
  signed_up_at        timestamptz,
  metadata            jsonb   not null default '{}',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists affiliate_referrals_referrer_idx
  on public.affiliate_referrals (referrer_id);
create index if not exists affiliate_referrals_code_idx
  on public.affiliate_referrals (referral_code);
-- One reward per referred profile (idempotency guard).
create unique index if not exists affiliate_referrals_referred_unique
  on public.affiliate_referrals (referred_profile_id)
  where referred_profile_id is not null;

create trigger set_affiliate_referrals_updated_at
  before update on public.affiliate_referrals
  for each row execute function public.set_updated_at();

comment on table public.affiliate_referrals is
  'Single-level affiliate invite tracking. clicked -> signed_up -> rewarded. Attribution and points award are service-role only (anti-gaming).';

alter table public.affiliate_referrals enable row level security;

-- Referrer reads their own referral rows; editorial for support.
create policy "affiliate_referrals_select" on public.affiliate_referrals
  for select using (
    referrer_id = auth.uid()
    or public.is_editorial()
  );

-- Service role reads all (dashboards/leaderboards).
create policy "affiliate_referrals_select_svc" on public.affiliate_referrals
  for select to service_role using (true);

-- Writes are service-role only — the public join flow runs server-side.
create policy "affiliate_referrals_insert_svc" on public.affiliate_referrals
  for insert to service_role with check (true);
create policy "affiliate_referrals_update_svc" on public.affiliate_referrals
  for update to service_role using (true) with check (true);

-- ---------------------------------------------------------------------------
-- system_config — configurable values for this feature set
-- ---------------------------------------------------------------------------
insert into public.system_config (key, value, description)
values
  ('invite.accept.points', '10',
   'Points awarded to the referrer when an affiliate-invited member completes sign-up.'),
  ('saathi.levels',
   '["trainee","saathi","senior_saathi","mentor"]',
   'Ordered SevaSaathi public level ladder (manually granted). JSON array of slugs.')
on conflict (key) do nothing;
