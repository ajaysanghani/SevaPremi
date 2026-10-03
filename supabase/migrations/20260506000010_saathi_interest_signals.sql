-- =============================================================================
-- P2.7 (Phase 1): saathi_interest_signals — public form capture for the
--                 SevaPremi Saathi Fellowship landing page.
-- Branch: claude/sleepy-wiles-14ebc9
-- Slot:   20260506000010
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
-- Plan:   .claude/plans/p2.7-saathi-fellowship-landing.md
--
-- Phase 2 (.claude/plans/p2.7.1-saathi-approval-lifecycle.md) adds profile
-- flags, approval terms, and an append-only history table — none of those
-- ship in this migration.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- saathi_interest_signals  (one row per public form submission)
-- PII columns: name, phone, email, locality_text — RLS limits SELECT to
-- editorial only, satisfying hard rule 10.
-- ---------------------------------------------------------------------------
create table public.saathi_interest_signals (
  id                                  uuid        primary key default gen_random_uuid(),

  -- contact
  name                                text        not null
                                        check (char_length(name) between 1 and 120),
  phone                               text        not null
                                        check (char_length(phone) between 6 and 32),
  email                               text
                                        check (email is null or char_length(email) <= 254),

  -- area + profile shape
  locality_text                       text        not null
                                        check (char_length(locality_text) between 1 and 240),
  age                                 int
                                        check (age is null or age between 16 and 100),
  languages                           text[]      not null default '{}',

  -- free-text intent
  why_text                            text
                                        check (why_text is null or char_length(why_text) <= 500),
  past_community_work_text            text
                                        check (past_community_work_text is null
                                               or char_length(past_community_work_text) <= 500),

  -- explicit confirmations — ALL three must be TRUE on insert
  time_3_to_6_months_confirmed        boolean     not null default false,
  no_political_role_confirmed         boolean     not null default false,
  charter_read_confirmed              boolean     not null default false,
  constraint sis_all_confirmations_required check (
    time_3_to_6_months_confirmed = true
    and no_political_role_confirmed = true
    and charter_read_confirmed = true
  ),

  -- attribution
  source                              text        not null default 'landing_page'
                                        check (source in ('landing_page','kendra_event','referral','other')),
  referrer_url                        text,
  utm_source                          text,
  utm_campaign                        text,

  -- soft link to a profile if the submitter was logged in
  user_id                             uuid        references public.profiles(id) on delete set null,

  created_at                          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------
-- review queue ordering (newest first)
create index sis_created_idx
  on public.saathi_interest_signals (created_at desc);

-- Phase 2 reconciliation lookups
create index sis_user_idx
  on public.saathi_interest_signals (user_id)
  where user_id is not null;

-- language filtering for cohort assembly
create index sis_languages_idx
  on public.saathi_interest_signals using gin (languages);

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.saathi_interest_signals enable row level security;

-- ── INSERT ──────────────────────────────────────────────────────────────────
-- Anyone (anon + authenticated) can submit interest. Application-layer
-- middleware rate-limits by IP — RLS does not.
create policy sis_insert_public on public.saathi_interest_signals
  for insert
  with check (true);

-- ── SELECT ──────────────────────────────────────────────────────────────────
-- Editorial only. PII (phone, email) MUST NOT leak to anon or other users.
create policy sis_select_editorial on public.saathi_interest_signals
  for select
  using (public.is_editorial() or public.is_content_admin());

-- The submitter themselves can see their OWN signal (helpful for
-- "you've already expressed interest" checks once Phase 2 reconciliation
-- ships). Restricted by user_id match — anonymous submissions remain
-- editorial-only.
create policy sis_select_own on public.saathi_interest_signals
  for select to authenticated
  using (user_id is not null and user_id = auth.uid());

-- ── UPDATE / DELETE ────────────────────────────────────────────────────────
-- No update or delete in Phase 1. Editorial review queue + reconciliation
-- ship in Phase 2 (p2.7.1) which will add column-scoped UPDATE policies.
-- Service-role (seeds, admin scripts) bypasses RLS by design.
-- Agent identity has no INSERT/UPDATE/DELETE on this table — enforced by
-- the absence of any policy granting those operations to the agent role.
