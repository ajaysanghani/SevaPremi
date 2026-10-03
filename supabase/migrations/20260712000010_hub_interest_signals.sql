-- =============================================================================
-- P4.6 (Slice B): hub_interest_signals — public "Apply to Start a Hub" form
--                 capture for the SevaPremi CoCreation Hub landing page.
-- Slot:   20260712000010
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (GitHub Actions only).
-- Plan:   .claude/plans/p4.6-cocreation-hub.md §5
-- ADR:    docs/adr/021-hub-interest-signals.md (freeze Class A waiver)
-- Mirrors the saathi_interest_signals idiom (20260506000010).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- hub_interest_signals  (one row per public form submission)
-- PII columns: contact_name, phone, email, locality_text — RLS limits SELECT
-- to editorial only, satisfying hard rule 10.
-- ---------------------------------------------------------------------------
create table public.hub_interest_signals (
  id                                  uuid        primary key default gen_random_uuid(),

  -- organization
  org_type                            text        not null
                                        check (org_type in (
                                          'academic','corporate','ngo','community',
                                          'government','startup','incubator_coworking',
                                          'professional_association','rwa','village_panchayat',
                                          'shg','religious_spiritual','youth'
                                        )),
  org_name                            text        not null
                                        check (char_length(org_name) between 1 and 160),

  -- contact
  contact_name                        text        not null
                                        check (char_length(contact_name) between 1 and 120),
  role_in_org                         text
                                        check (role_in_org is null or char_length(role_in_org) <= 120),
  phone                               text        not null
                                        check (char_length(phone) between 6 and 32),
  email                               text
                                        check (email is null or char_length(email) <= 254),

  -- where + shape of the intended hub
  locality_text                       text        not null
                                        check (char_length(locality_text) between 1 and 240),
  expected_members                    text
                                        check (expected_members is null or expected_members in (
                                          'under_10','10_15','15_30','30_plus'
                                        )),
  -- Bounded at the DB because anon can insert directly via PostgREST once
  -- grants land — Zod alone doesn't protect this table. CHECK cannot
  -- subquery, so element sizes are bounded via the serialized total.
  circles_interested                  text[]      not null default '{}'
                                        check (
                                          coalesce(array_length(circles_interested, 1), 0) <= 10
                                          and char_length(array_to_string(circles_interested, ',')) <= 800
                                        ),

  -- free-text intent
  why_text                            text
                                        check (why_text is null or char_length(why_text) <= 500),

  -- explicit consent — must be TRUE on insert (submit = consent to contact)
  contact_consent_confirmed           boolean     not null default false,
  constraint his_contact_consent_required check (contact_consent_confirmed = true),

  -- attribution
  source                              text        not null default 'landing_page'
                                        check (source in ('landing_page','stakeholder_page','referral','other')),
  referrer_url                        text
                                        check (referrer_url is null or char_length(referrer_url) <= 2048),
  utm_source                          text
                                        check (utm_source is null or char_length(utm_source) <= 120),
  utm_campaign                        text
                                        check (utm_campaign is null or char_length(utm_campaign) <= 120),

  -- soft link to a profile if the submitter was logged in
  user_id                             uuid        references public.profiles(id) on delete set null,

  created_at                          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------
-- review queue ordering (newest first)
create index his_created_idx
  on public.hub_interest_signals (created_at desc);

-- org-type filter pills on /admin/cocreation-hub
create index his_org_type_idx
  on public.hub_interest_signals (org_type);

-- reconciliation lookups
create index his_user_idx
  on public.hub_interest_signals (user_id)
  where user_id is not null;

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.hub_interest_signals enable row level security;

-- ── INSERT ──────────────────────────────────────────────────────────────────
-- Anyone (anon + authenticated) can submit interest. There is NO volume rate
-- limit on this table today (the platform's rate_limit_policies helper is
-- user/tier-based and cannot cover anonymous inserts); abuse is bounded by
-- the payload CHECKs above, and a volume limit is a follow-up if needed.
create policy his_insert_public on public.hub_interest_signals
  for insert
  with check (true);

-- ── SELECT ──────────────────────────────────────────────────────────────────
-- Editorial only. PII (contact_name, phone, email) MUST NOT leak to anon or
-- other users.
create policy his_select_editorial on public.hub_interest_signals
  for select
  using (public.is_editorial() or public.is_content_admin());

-- The submitter themselves can see their OWN signal — anonymous submissions
-- remain editorial-only.
create policy his_select_own on public.hub_interest_signals
  for select to authenticated
  using (user_id is not null and user_id = auth.uid());

-- ── UPDATE / DELETE ────────────────────────────────────────────────────────
-- No update or delete in this phase. A review-status workflow (mirroring the
-- Saathi Phase-2 pattern) ships only if lead volume justifies it.
-- Service-role (seeds, admin scripts) bypasses RLS by design.
-- Agent identity has no INSERT/UPDATE/DELETE on this table — enforced by
-- the absence of any policy granting those operations to the agent role.

-- =============================================================================
-- GRANTS — RLS gates rows, but the roles still need table privileges (the
-- June 2026 audit had to backfill exactly these for saathi_interest_signals;
-- see 20260612000001_db_audit_missing_grants.sql lines 151–152).
-- =============================================================================
grant insert on public.hub_interest_signals to anon, authenticated;  -- public apply form
grant select on public.hub_interest_signals to authenticated;        -- own/editorial (RLS-trimmed)

-- =============================================================================
-- hub_interest_signals_safe — PII-safe projection for editorial list surfaces
-- (hard rule 10). security_invoker = true inherits the base-table RLS, so
-- anon still sees nothing and non-editorial users still see only their own
-- rows. Admin list reads MUST come through this view; the raw table is read
-- only by the explicit per-row "reveal contact" step on /admin/cocreation-hub.
-- Idiom: 20260612000002_saathi_applications_safe.sql.
-- =============================================================================
create or replace view public.hub_interest_signals_safe
with (security_invoker = true) as
select
  id,
  org_type,
  org_name,
  contact_name,
  role_in_org,
  public.redact_phone(phone) as phone,
  public.redact_email(email) as email,
  locality_text,
  expected_members,
  circles_interested,
  why_text,
  source,
  referrer_url,
  utm_source,
  utm_campaign,
  user_id,
  created_at
from public.hub_interest_signals;

comment on view public.hub_interest_signals_safe is
  'PII-safe projection of hub_interest_signals (hard rule 10). phone/email are '
  'masked via redact_*(). security_invoker=true inherits the base RLS. '
  'Editorial list surfaces read through this view; raw table access is limited '
  'to the explicit per-row reveal step on /admin/cocreation-hub.';

grant select on public.hub_interest_signals_safe to authenticated;
