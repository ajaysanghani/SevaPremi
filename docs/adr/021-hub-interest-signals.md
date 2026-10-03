# ADR 021 — `hub_interest_signals` (CoCreation Hub apply form — new additive table)

> **Status:** Accepted · 12 Jul 2026
> **Decided by:** Ajay (founder), via approval of `.claude/plans/p4.6-cocreation-hub.md` §5
> **Builds on:** the `saathi_interest_signals` lead-capture idiom (migration `20260506000010`, P2.7 Phase 1) — public-insert / editorial-select / no-update; [ADR 019](019-member-opportunities.md) / [ADR 020](020-portfolio-items.md) (micro-ADR precedent for additive tables during the freeze)
> **Freeze waiver:** yes — one new additive table (freeze Class A) during the v2 freeze (to 2027-05).

## Context

P4.6 ships the SevaPremi CoCreation Hub landing (`/cocreation-hub`) — the
institutional on-ramp. Slice A launched with a WhatsApp/mailto hand-off; the
founder spec asks for a real application form ("Apply to Start a Hub").
Submissions are organization-level leads: org type + org name + a contact,
not personal volunteering signals, so `saathi_interest_signals` cannot be
reused without corrupting its shape. No existing table fits (feature_requests
is product feedback; stakeholders is a public directory, not a lead queue).

## Decision

Create one new additive table, `hub_interest_signals`, mirroring the Saathi
lead-capture idiom:

| Column                                         | Type          | Constraint                                                                                                                                                                                                      |
| ---------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                           | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                                                                                                                                                                         |
| `org_type`                                     | `text`        | `NOT NULL CHECK IN` (13 values: `academic`,`corporate`,`ngo`,`community`,`government`,`startup`,`incubator_coworking`,`professional_association`,`rwa`,`village_panchayat`,`shg`,`religious_spiritual`,`youth`) |
| `org_name`                                     | `text`        | `NOT NULL`, 1–160 chars                                                                                                                                                                                         |
| `contact_name`                                 | `text`        | `NOT NULL`, 1–120 chars                                                                                                                                                                                         |
| `role_in_org`                                  | `text`        | nullable, ≤120 chars                                                                                                                                                                                            |
| `phone`                                        | `text`        | `NOT NULL`, 6–32 chars (PII)                                                                                                                                                                                    |
| `email`                                        | `text`        | nullable, ≤254 chars (PII)                                                                                                                                                                                      |
| `locality_text`                                | `text`        | `NOT NULL`, 1–240 chars                                                                                                                                                                                         |
| `expected_members`                             | `text`        | nullable `CHECK IN ('under_10','10_15','15_30','30_plus')`                                                                                                                                                      |
| `circles_interested`                           | `text[]`      | `NOT NULL DEFAULT '{}'` — Working Circle names, free strings                                                                                                                                                    |
| `why_text`                                     | `text`        | nullable, ≤500 chars                                                                                                                                                                                            |
| `contact_consent_confirmed`                    | `boolean`     | `NOT NULL DEFAULT false` + table CHECK requiring `true` (submit = consent to be contacted)                                                                                                                      |
| `source`                                       | `text`        | `NOT NULL DEFAULT 'landing_page'` `CHECK IN ('landing_page','stakeholder_page','referral','other')`                                                                                                             |
| `referrer_url` / `utm_source` / `utm_campaign` | `text`        | nullable attribution                                                                                                                                                                                            |
| `user_id`                                      | `uuid`        | nullable `REFERENCES profiles(id) ON DELETE SET NULL`                                                                                                                                                           |
| `created_at`                                   | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                                        |

**RLS + grants (hard rules 1 + 10):** INSERT open to anon + authenticated
(public form); SELECT restricted to `is_editorial() OR is_content_admin()`,
plus `select_own` for a signed-in submitter's own row; **no UPDATE/DELETE
policies** in this phase; agent identity has no write path. Explicit table
grants ship in the same migration (`insert` → anon+authenticated, `select` →
authenticated) — the June 2026 audit had to backfill exactly these for
`saathi_interest_signals`, so they are not left to defaults. PII columns
(`phone`, `email`, `contact_name`, `locality_text`) never reach anon.

**Safe view (hard rule 10):** editorial _list_ surfaces read
`hub_interest_signals_safe` (`security_invoker = true`), which masks
`phone`/`email` via `redact_phone()`/`redact_email()` — the
`saathi_applications_safe` idiom. The raw table is read by exactly one
surface: the per-row **"Reveal contact"** step on `/admin/cocreation-hub`
(single row, deliberate editorial click) — that is this ADR's justification
for raw access.

**Abuse bounds:** anon can insert directly via PostgREST once grants land,
so the payload is bounded at the DB, not just in Zod — length CHECKs on
every text column (incl. `referrer_url` ≤2048, `utm_*` ≤120) and
`circles_interested` capped at 10 elements / 800 serialized chars. There is
**no volume rate limit** on this table today: the platform's
`rate_limit_policies` helper is user/tier-based and cannot cover anonymous
inserts. A volume limit is a named follow-up if abuse appears.

**Zod parity (hard rule 2):** `hubInterestSignalSchema` in
`packages/validators` shares the CHECK sets via exported const arrays; a
parity test in `packages/db/src/__tests__` pins migration ↔ validator.

## Alternatives rejected

- **Reuse `saathi_interest_signals`** — wrong grain (person vs organization);
  its three Saathi-specific confirmation booleans are NOT NULL + CHECK true.
- **A generic `leads` table** — speculative abstraction; two lead tables with
  different shapes do not justify a polymorphic third.
- **Defer to Hub-structure ADR** — lead capture is needed now; hub _entities_
  (Format engine vs Community Groups) remain a separate future decision and
  nothing here constrains it.

## Consequences

- Editorial reviews submissions at `/admin/cocreation-hub` (read-only queue
  over the safe view with per-row contact reveal; status workflow deferred
  until volume justifies it — mirror of the Saathi Phase-2 pattern if
  needed).
- Contact happens off-platform (WhatsApp/email) during the pilot; no
  autoresponder (Resend wiring is a fast-follow).
- Reconciliation of anonymous leads to later-created accounts is possible via
  `user_id` when the submitter was signed in, else manual.
