-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 7 · Stakeholders
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: stakeholders (extended + absorbs organizations E1),
--         entity_stakeholders (polymorphic M:N, E3)
-- (government_schemes, content_schemes, office_holders: on-ship [fwd])
-- =============================================================================

-- HR7 clean-slate: drop P1 stakeholders ('role' column; v2 uses 'kind').
-- CASCADE removes FK constraints from still-live P1 tables without dropping them.
drop table if exists public.stakeholders cascade;

-- ---------------------------------------------------------------------------
-- stakeholders (EXTEND + absorbs organizations; E1)
-- PII: contact_email, contact_phone → stakeholders_safe view
-- ---------------------------------------------------------------------------
create table if not exists public.stakeholders (
  id                        uuid    primary key default gen_random_uuid(),
  slug                      text    not null unique,
  name                      text    not null,
  kind                      text    not null default 'other'
                            check (kind in (
                              'govt_body', 'ngo', 'rwa', 'individual', 'media',
                              'corporate', 'school', 'family', 'office', 'other'
                            )),
  jurisdiction_layer        text,
  jurisdiction_value        text,
  cross_border              boolean not null default false,
  pincode                   text,
  district                  text,
  state                     text,
  website                   text,
  description               text,
  locality_id               uuid,
  is_account                boolean not null default false,
  flags                     jsonb   not null default '{}',
  onboarding_status         text,
  category                  text,   -- legacy A–J mirror (D5 hybrid)
  primary_lever             text
                            check (primary_lever in (
                              'regulate', 'fund', 'implement', 'advocate',
                              'monitor', 'service_delivery'
                            )),
  mandate_summary           text,
  citizen_grievance_channel text,
  key_programs              jsonb   not null default '[]',
  -- PII columns (HR10) — raw only for owner + editorial; _safe view redacts
  contact_email             text,
  contact_phone             text,
  -- logo storage triple
  logo_bucket               text,
  logo_key                  text,
  logo_visibility           text    check (logo_visibility in ('public', 'private', 'pii')),
  state_code                text,
  city_slug                 text,
  source                    text,
  verified                  boolean not null default false,
  verified_by               uuid,
  verified_at               timestamptz,
  last_verified_year        text,
  created_by                uuid,
  deleted_at                timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

-- Idempotent CSV import deduplication index
create unique index if not exists stakeholders_name_jurisdiction_idx
  on public.stakeholders (name, jurisdiction_layer, jurisdiction_value)
  where deleted_at is null;

create index if not exists stakeholders_locality_idx on public.stakeholders (locality_id);
create index if not exists stakeholders_kind_idx on public.stakeholders (kind);
create index if not exists stakeholders_verified_idx on public.stakeholders (verified);

create trigger set_stakeholders_updated_at
  before update on public.stakeholders
  for each row execute function public.set_updated_at();

alter table public.stakeholders enable row level security;

create policy "stakeholders_select" on public.stakeholders
  for select using (
    (verified = true and deleted_at is null)
    or created_by = auth.uid()
    or public.can_moderate()
  );

create policy "stakeholders_insert" on public.stakeholders
  for insert with check (
    auth.uid() is not null
    and (created_by = auth.uid() or created_by is null)
  );

create policy "stakeholders_update" on public.stakeholders
  for update using (
    created_by = auth.uid()
    or public.can_moderate()
  );

-- _safe view: mask PII contact columns for editorial reads
create or replace view public.stakeholders_safe
  with (security_invoker = true)
as
  select
    id, slug, name, kind,
    jurisdiction_layer, jurisdiction_value, cross_border,
    pincode, district, state, website, description,
    locality_id, is_account, flags, onboarding_status,
    category, primary_lever, mandate_summary,
    citizen_grievance_channel, key_programs,
    public.redact_email(contact_email) as contact_email,
    public.redact_phone(contact_phone) as contact_phone,
    logo_bucket, logo_key, logo_visibility,
    state_code, city_slug, source, verified, verified_at,
    last_verified_year, created_by, deleted_at, created_at, updated_at
  from public.stakeholders;

-- ---------------------------------------------------------------------------
-- entity_stakeholders (GENERALISE ← content_stakeholders / problem_stakeholders; E3)
-- ---------------------------------------------------------------------------
create table if not exists public.entity_stakeholders (
  entity_type     text  not null
                  check (entity_type in ('content', 'action_circle')),
  entity_id       uuid  not null,
  stakeholder_id  uuid  not null,
  relation        text  not null default 'responsible'
                  check (relation in (
                    'responsible', 'contributor', 'affected', 'supporter', 'funder'
                  )),
  added_by        uuid  not null,
  added_at        timestamptz not null default now(),
  notified_at     timestamptz,
  primary key (entity_type, entity_id, stakeholder_id, relation)
);

create index if not exists entity_stakeholders_entity_idx
  on public.entity_stakeholders (entity_type, entity_id);

create index if not exists entity_stakeholders_stakeholder_idx
  on public.entity_stakeholders (stakeholder_id);

alter table public.entity_stakeholders enable row level security;

create policy "entity_stakeholders_select" on public.entity_stakeholders
  for select using (public.auth_can_see(entity_type, entity_id));

create policy "entity_stakeholders_insert" on public.entity_stakeholders
  for insert with check (
    added_by = auth.uid()
    and public.auth_can_see(entity_type, entity_id)
  );

-- Only notified_at can be updated; editorial can update any field
create policy "entity_stakeholders_update" on public.entity_stakeholders
  for update using (
    added_by = auth.uid()
    or public.can_moderate()
  );

create policy "entity_stakeholders_delete" on public.entity_stakeholders
  for delete using (
    added_by = auth.uid()
    or public.can_moderate()
  );
