# SevaPremi v2 — consent & DPDP model

> **Status:** DRAFT — companion to the v2 freeze blueprint. · **Date:** 21 May 2026
>
> Explains how SevaPremi captures, stores, enforces, and lets users withdraw
> **consent** under India's **DPDP Act 2023**, and how that maps to the v2
> schema. Companion to [data-entry-flows](data-entry-flows.md) (flows 1 & 27),
> [tables](tables.md) (`consent_receipts`, `support_tickets`),
> [rls-matrix](rls-matrix.md), and CLAUDE.md hard rule 10 (PII).

## 1. DPDP in one paragraph

The **Digital Personal Data Protection Act, 2023** is India's data-protection
law (its GDPR-equivalent). For a platform that processes personal data, it
requires consent that is **informed, specific/granular, opt-in for
non-essential uses, freely withdrawable, and auditable** — plus a way for
people to exercise **data-subject rights** (access, correction, erasure) and a
**grievance** channel. SevaPremi handles real PII (phone, locality, photos,
Aadhaar last-4 for Saathis), so consent is captured **at the point of
collection**, not bolted on afterwards.

Two things are kept separate throughout:

- **Consent** decides **whether** a given use of personal data is permitted.
- **PII rules** (hard rule 10) decide **how** that data is stored and shown
  (column-level, `redact_*`, `_safe` views, pgsodium, no PII in generic
  `jsonb`/transcripts — see the [PII surface register](rls-matrix.md)).

## 2. The three-tier consent (captured at onboarding — flow 1)

The first-visit banner + the onboarding step present three tiers:

| Tier                | What it permits                                                                                                                    | Default                                                                                                                                    | Gates (the write it unlocks)                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| **Essential**       | Strictly necessary to run the service — auth/session, security, and the data you _explicitly submit_ (your problem, your profile). | **Always on** — not a toggle. Under DPDP this is _necessary/legitimate use_; you're informed but can't opt out and still use the platform. | n/a (no consent receipt needed).                    |
| **Personalization** | Using your _behaviour_ (reactions, views, locality, language) to tailor your feed and recommendations.                             | **Opt-in** (off unless ticked).                                                                                                            | `user_interests` compute → Matching-Engine ranking. |
| **Attribution**     | Tracking _which share/referral led to your signup_ (the `?ref=` first-touch cookie).                                               | **Opt-in** (off unless ticked).                                                                                                            | `share_attributions` rows + the attribution cookie. |

So a sample value **`personalization ✓, attribution ✗`** means: the user
allowed feed personalization (their `user_interests` may be computed) but
declined referral attribution (no `share_attributions` row, no `?ref` cookie —
the sharer who referred them gets no credited signup). Essential is implicitly
on, which is why it isn't shown as a ✓/✗ toggle.

## 3. The full consent-purpose taxonomy

Consent is **not only** the three cookie tiers. Several content/identity
actions need their own consent. All of them are rows in **`consent_receipts`**,
discriminated by `purpose`:

| `purpose`              | What it covers                                                                     | Captured when                          |
| ---------------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
| `dpdp_personalization` | Behaviour-based personalization (tier 2 above)                                     | onboarding / privacy settings          |
| `dpdp_attribution`     | Referral-chain attribution (tier 3 above)                                          | onboarding / privacy settings          |
| `pocso_youth`          | A guardian's consent for an **under-18** to participate (POCSO + DPDP minors rule) | youth onboarding (by `guardian_id`)    |
| `beneficiary_story`    | A beneficiary agreeing their case may be told in a Story                           | before a story about them is published |
| `named_in_story`       | A person agreeing to be **named/shown** (vs anonymised) in a Story                 | at story authoring                     |
| `beneficiary_voice`    | A beneficiary joining the rotating Beneficiary-Voice panel                         | when invited to the panel              |

This is the same "one uniform registry, `kind`/`purpose`-discriminated"
pattern used elsewhere in v2 — see [decisions C6](decisions.md).

## 4. How consent is captured & stored

- **Where captured:** onboarding (flow 1) for the DPDP tiers; _contextually_
  for the rest (e.g. the `named_in_story` prompt appears when an author tries
  to name a real person).
- **Fast mirror (near-term):** `profiles.consent_jsonb` holds the current
  toggle state for quick client reads. Exists today.
- **The ledger (`consent_receipts`, `[fwd]`):** one row per **granted**
  purpose — `subject_profile_id`, `purpose`, `granted_by` (the guardian, for
  minors), `consented_at`, `revoked_at`, `evidence` (storage triple, e.g. a
  signed guardian form), `data_ref`, `metadata`. This is the **authoritative,
  append-only audit trail**.
- **Cookie:** a `consent` cookie gates client-side behaviour before the user
  is even authenticated (the first-visit banner).

> Until the full DPDP consent UI ships, near-term consent lives in
> `profiles.consent_jsonb`; `consent_receipts` is the fuller ledger that
> supersedes it (it's marked `[fwd]` in the catalog).

## 5. Enforcement is gated, not assumed

A purpose being un-consented means the corresponding write **does not happen** —
the same "schema enforces the policy" stance as RLS and non-custody:

| Un-consented purpose                   | What the app must NOT do                                                                           |
| -------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Personalization                        | compute/store `user_interests`; the feed falls back to non-personalized (locality + recency only). |
| Attribution                            | set the `?ref` cookie or write `share_attributions`.                                               |
| `beneficiary_story` / `named_in_story` | publish a Story that identifies that person — the author is forced to anonymise.                   |
| `pocso_youth` (absent)                 | let an under-18 publish any public content; `identity_suppressed` stays true.                      |

## 6. Withdrawal & audit

- Users withdraw at **`/[locale]/settings/privacy`**.
- Withdrawal is **append-only**: it sets `consent_receipts.revoked_at`
  (never DELETE), so "what was consented, when, and when revoked" is always
  provable.
- Revocation **propagates**: revoking attribution triggers purge of that
  user's `share_attributions`; revoking personalization clears/freezes
  `user_interests`.

## 7. Data-subject rights (access / correction / erasure)

DPDP gives people the right to access, correct, and erase their data, plus a
grievance mechanism. In v2 these run through the **support subsystem**:

- A user files a **`support_tickets`** row with `kind='data_request'`
  (see [data-entry-flows](data-entry-flows.md) flow 27).
- **Access/export** → `/account/export`; **erasure** → `/account/delete`
  (soft-delete → hard-delete after the legal retention window).
- The ticket's SLA + assignment + reply thread (`support_ticket_messages`) is
  the **grievance-redressal** record DPDP expects.

## 8. Minors (under-18)

- `profiles.is_under_18`, `guardian_id`, `identity_suppressed` — minors never
  expose name/face/school publicly.
- Participation requires a `consent_receipts(purpose='pocso_youth')` row whose
  `granted_by` is the guardian.
- Any youth payout (`youth_payouts`) carries a
  `parental_consent_receipt_id` FK back to that receipt.

## 9. Placeholder profiles & scraped public data (v2.1)

To bootstrap a useful map of who is already doing seva work — local
authorities, NGOs, panchayats, schools, known changemakers — v2.1 ingests
**publicly-available** information into **placeholder** records
(`profiles.is_placeholder = true`, or a placeholder `organizations` row). The
real person/org can later **claim** it. This is privacy-sensitive, so it has
its own rules.

**Lawful basis.** Scraped data is still _personal data_ under DPDP. We rely on
the **publicly-available-data** carve-out (DPDP §3(c)(ii)) — data the principal
or a public authority already made public — and nothing else. That basis is
narrow, so three limits apply at ingestion:

- **Minimisation.** Only public, _factual_ fields (name, public role, public
  org, locality, a public contact already published in that role). **Never**
  sensitive PII: no Aadhaar/PAN/bank, no `dob`, no `precise_geo`, no private
  phone/email. The pgsodium-encrypted columns stay **empty** for placeholders.
- **No behavioural processing.** A placeholder gets **no** personalization, no
  `user_interests`, no attribution, no trust-score — those need consent the
  placeholder hasn't given. It is a static factual listing only.
- **Suppressed display.** Placeholders render with an **"unclaimed / sourced
  from public records"** badge and `identity_suppressed`-style limits; they are
  excluded from leaderboards, endorsements weighting, and public-figure
  amplification until claimed.

**Claiming (`claims`).** When the real subject arrives, they file a `claims`
row (subject = the placeholder, claimant = their authenticated profile).
Editorial verifies identity (the same evidence path as authority badges), then
on approve sets `profiles.claimed_by` + `claimed_at` and the record converts to
a **normal, consented profile**. From that moment the person's **own consent
tiers** (section 2) govern all further processing — the §3(c)(ii) basis is
replaced by first-party consent. The `claims` decision is written to
`audit_log` (trust-relevant). A rejected or contested claim never flips
ownership; disputes escalate to editorial/mediation.

**Rights before a claim.** A data principal does **not** have to claim in order
to exercise rights. Anyone — the subject or a third party — can request
**correction or takedown** of a placeholder via `support_tickets`
(`kind='data_request'`, section 7), and editorial must action it on the same
DPDP SLA. Takedown wins over "it was public": if asked, we delete the
placeholder rather than argue the carve-out.

**No back-doors.** Scraped text lands only in the same classified columns as
any other content — never raw PII into generic `jsonb`/notes
([decisions C7](decisions.md)). The ingestion job writes through the service
role into reviewable rows; like all agentic intake it cannot publish silently
(hard rule 3) — placeholders enter **unverified** and editorial-gated.

## 10. Where it lives in the schema (quick map)

| Concern                          | Table / column                                                      |
| -------------------------------- | ------------------------------------------------------------------- |
| Current toggle state (fast read) | `profiles.consent_jsonb`                                            |
| Authoritative consent ledger     | `consent_receipts` (purpose, consented_at, revoked_at, granted_by)  |
| Minor flags + guardian           | `profiles.is_under_18` / `guardian_id` / `identity_suppressed`      |
| Data-subject request / grievance | `support_tickets (kind='data_request')` + `support_ticket_messages` |
| Personalization output (gated)   | `user_interests`                                                    |
| Attribution output (gated)       | `share_attributions`                                                |
| Placeholder (scraped) record     | `profiles.is_placeholder` / `claimed_by` / `claimed_at`             |
| Claim request + decision         | `claims` (subject, claimant, status) + `audit_log`                  |
| Youth payout consent link        | `youth_payouts.parental_consent_receipt_id`                         |
| Re-entry consent vote            | `reformed_actor_re_entries.consent_vote_summary`                    |

## 11. References

- [data-entry-flows](data-entry-flows.md) — flow 1 (onboarding consent),
  flow 27 (data-request via support).
- [tables](tables.md) — `consent_receipts` (cluster 1), `support_tickets` /
  `support_ticket_messages` (cluster 14).
- [rls-matrix](rls-matrix.md) — PII surface register + consent/PII negative tests.
- [decisions C7](decisions.md) — PII-has-no-back-doors rule.
- CLAUDE.md hard rule 10 (column-level PII) and the
  `docs/expert-review-posts-architecture.md` DPDP section (the original
  three-tier banner design).
