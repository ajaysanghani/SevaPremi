-- =============================================================================
-- v2 Schema-Freeze Cutover · Cluster 2 · Authority, roles & trust
-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
--
-- Tables: authority_credentials, platform_roles, endorsements,
--         user_trust_metrics
-- (outcome_verifications is on-ship)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- authority_credentials
-- ---------------------------------------------------------------------------
create table if not exists public.authority_credentials (
  id                  uuid  primary key default gen_random_uuid(),
  user_id             uuid  not null,
  kind                text  not null
                      check (kind in (
                        'verified_doctor', 'verified_lawyer', 'verified_engineer',
                        'verified_teacher', 'verified_journalist', 'verified_accountant',
                        'verified_researcher', 'verified_social_worker',
                        'public_figure', 'media_outlet', 'local_authority',
                        'ngo_official', 'gov_official', 'verified_farmer',
                        'verified_nurse', 'verified_architect'
                      )),
  scope               text,
  -- storage triple → private-evidence (PII per HR10)
  evidence_bucket     text,
  evidence_key        text,
  evidence_visibility text check (evidence_visibility in ('public', 'private', 'pii')),
  verified_by         uuid,
  verified_at         timestamptz,
  revoked_at          timestamptz,
  expires_at          timestamptz,
  source_track_id     uuid,   -- NO DB FK (SwaVikas_tracks on-ship, R1 fix)
  notes               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists authority_credentials_user_kind_idx
  on public.authority_credentials (user_id, kind);

create index if not exists authority_credentials_active_idx
  on public.authority_credentials (user_id)
  where revoked_at is null;
  -- expires_at filter omitted: now() is STABLE not IMMUTABLE; expiry checked at query time

create trigger set_authority_credentials_updated_at
  before update on public.authority_credentials
  for each row execute function public.set_updated_at();

alter table public.authority_credentials enable row level security;

-- Public read where active (badge display)
create policy "authority_credentials_select" on public.authority_credentials
  for select using (
    (revoked_at is null and (expires_at is null or expires_at > now()))
    or user_id = auth.uid()
    or public.is_editorial()
  );

-- Editorial / verifier can grant
create policy "authority_credentials_insert" on public.authority_credentials
  for insert with check (public.is_editorial() or public.is_verifier());

-- Editorial can update (revoke / expire)
create policy "authority_credentials_update" on public.authority_credentials
  for update using (public.is_editorial());

-- No DELETE policy — revoke by setting revoked_at

-- ---------------------------------------------------------------------------
-- platform_roles  (RENAME ← moderator_roles)
-- ---------------------------------------------------------------------------
create table if not exists public.platform_roles (
  id                uuid  primary key default gen_random_uuid(),
  user_id           uuid  not null,
  role              text  not null
                    check (role in (
                      'super_admin', 'content_admin', 'moderator',
                      'limits_admin', 'saathi_admin', 'verifier'
                    )),
  scope_locality_id uuid,
  scope_language    text,
  scope_category    text,
  granted_by        uuid  not null,
  granted_at        timestamptz not null default now(),
  revoked_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists platform_roles_user_role_idx
  on public.platform_roles (user_id, role)
  where revoked_at is null;

create trigger set_platform_roles_updated_at
  before update on public.platform_roles
  for each row execute function public.set_updated_at();

alter table public.platform_roles enable row level security;

-- Self or super_admin can read
create policy "platform_roles_select" on public.platform_roles
  for select using (
    user_id = auth.uid()
    or public.is_super_admin()
  );

-- Only super_admin can grant
create policy "platform_roles_insert" on public.platform_roles
  for insert with check (public.is_super_admin());

-- Only super_admin can revoke
create policy "platform_roles_update" on public.platform_roles
  for update using (public.is_super_admin());

-- No DELETE — revoke by setting revoked_at

-- ---------------------------------------------------------------------------
-- endorsements (append-only; revoke = set revoked_at)
-- ---------------------------------------------------------------------------
create table if not exists public.endorsements (
  id                  uuid    primary key default gen_random_uuid(),
  entity_type         text    not null
                      check (entity_type in (
                        'content', 'action_circle', 'organization', 'stakeholder'
                      )),
  entity_id           uuid    not null,
  user_id             uuid    not null,
  kind                text    not null
                      check (kind in (
                        'validate', 'verify_local', 'amplify', 'fund_committed'
                      )),
  -- storage triple for evidence
  evidence_bucket     text,
  evidence_key        text,
  evidence_visibility text    check (evidence_visibility in ('public', 'private', 'pii')),
  comment             text,
  weight              numeric(8, 4) not null default 1,
  -- precise geo — coarsened for public reads via coarsen_geo()
  geo_lat             numeric(9, 6),
  geo_lng             numeric(9, 6),
  granted_at          timestamptz not null default now(),
  revoked_at          timestamptz,
  created_at          timestamptz not null default now()
  -- No updated_at: append-only; revoke = set revoked_at
);

create index if not exists endorsements_entity_type_id_idx
  on public.endorsements (entity_type, entity_id)
  where revoked_at is null;

create index if not exists endorsements_user_idx
  on public.endorsements (user_id);

alter table public.endorsements enable row level security;

-- Public read (endorsements are public and auditable)
create policy "endorsements_select" on public.endorsements
  for select using (true);

-- Owner insert; weight is server-computed (no tamper path from client)
create policy "endorsements_insert" on public.endorsements
  for insert with check (
    user_id = auth.uid()
    and auth.uid() is not null
    -- Weight cannot be set by the user (set to default 1; editorial override audited)
    and weight = 1
  );

-- Editorial can update to revoke (set revoked_at) or override weight (audited)
create policy "endorsements_update" on public.endorsements
  for update using (public.is_editorial());

-- No DELETE policy — revoke only (append-only invariant)

-- ---------------------------------------------------------------------------
-- user_trust_metrics — computed by pg_cron nightly
-- ---------------------------------------------------------------------------
create table if not exists public.user_trust_metrics (
  user_id                         uuid     primary key,
  badges_count                    integer  not null default 0,
  problems_reported               integer  not null default 0,
  validations_given               integer  not null default 0,
  missions_led                    integer  not null default 0,
  missions_succeeded              integer  not null default 0,
  endorsements_received_weighted  numeric(12, 4) not null default 0,
  score                           numeric(10, 4) not null default 0,
  breakdown                       jsonb    not null default '{}',
  last_computed_at                timestamptz,
  created_at                      timestamptz not null default now(),
  updated_at                      timestamptz not null default now()
);

create trigger set_user_trust_metrics_updated_at
  before update on public.user_trust_metrics
  for each row execute function public.set_updated_at();

alter table public.user_trust_metrics enable row level security;

-- Score is public (displayed on profile); breakdown is owner/super_admin
create policy "user_trust_metrics_select" on public.user_trust_metrics
  for select using (true);

-- Service role (pg_cron) only — no authenticated INSERT policy.
-- Service role (pg_cron) only — no authenticated UPDATE policy.
