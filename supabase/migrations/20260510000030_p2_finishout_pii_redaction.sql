-- =============================================================================
-- P2.0 finish-out: PII redaction pattern + locality_digest_subscribers_safe
--
-- Establishes the SQL pattern referenced (but not built) by
-- p2.0-foundations.md §3.5 — "logs redact via existing redact_pii_view
-- pattern (added in P2 follow-up)". Closes the hard-rule-10 forward gap
-- before the next admin surface needs it.
--
-- The pattern has two halves:
--
--   1. Pure redaction functions, named redact_<type>(raw) → text.
--      Today: redact_email(). Future PRs add redact_phone(),
--      redact_aadhaar_last4(), redact_pan_last4(), etc. as their
--      consumers land. Each is IMMUTABLE + PARALLEL SAFE so the planner
--      can inline them.
--
--   2. <table>_safe views with security_invoker = true. Each view:
--      - replaces every PII column with its redact_*() call,
--      - and acts as an explicit column allowlist — sensitive non-PII
--        columns (e.g. razorpay payment IDs, single-use credentials
--        like unsubscribe_token) are dropped, not redacted.
--      - inherits row-level RLS from the underlying table.
--
-- Convention: a future admin surface that lists subscribers reads from
-- locality_digest_subscribers_safe. Code reaching for the raw table
-- needs a justification (e.g. an audited "reveal" server action gated
-- to a specific role). Today's only readers — the unsubscribe-by-token
-- page and the server-action insert — are unaffected because they
-- have legitimate need for the raw email.
--
-- Branch: p2.0/finishout-pii-redaction
-- Slot:   20260510000030
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
--
-- Plan: .claude/plans/p2.0-finishout.md  PR 2.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. redact_email(raw text) → text
--    Mask: first char of local part + '***@' + domain.
--    'ajay@10xgrowth.com' → 'a***@10xgrowth.com'
--    Owner-recognisable; useless for spam, doxxing, or list-resale.
-- ---------------------------------------------------------------------------
create or replace function public.redact_email(raw text)
returns text
language sql
immutable
parallel safe
as $$
  select case
    when raw is null                           then null
    when raw = ''                              then raw
    when position('@' in raw) = 0              then '***'
    when position('@' in raw) = 1              then '***@' || substring(raw from 2)
    else substr(raw, 1, 1) || '***@'
       || substring(raw from position('@' in raw) + 1)
  end
$$;

comment on function public.redact_email(text) is
  'P2.0 finish-out: PII-redact an email address. '
  'First letter + ***@ + domain. NULL/empty pass through unchanged. '
  'IMMUTABLE so the planner can inline it inside views.';

-- ---------------------------------------------------------------------------
-- 2. locality_digest_subscribers_safe — first consumer of the pattern
--    Column allowlist (no razorpay_*, no unsubscribe_token).
--    security_invoker=true → inherits the table's RLS (owner OR editorial).
-- ---------------------------------------------------------------------------
create or replace view public.locality_digest_subscribers_safe
with (security_invoker = true) as
select
  id,
  public.redact_email(email) as email,
  locality_id,
  locale,
  user_id,
  status,
  consent_marketing,
  created_at,
  updated_at
from public.locality_digest_subscribers;

comment on view public.locality_digest_subscribers_safe is
  'P2.0 finish-out (10 May 2026): PII-safe projection of '
  'locality_digest_subscribers. email is masked via redact_email(); '
  'razorpay_* and unsubscribe_token are intentionally omitted '
  '(column allowlist, not just column redaction). security_invoker=true '
  'inherits the underlying owner-or-editorial RLS.';

grant select on public.locality_digest_subscribers_safe to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
