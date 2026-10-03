# SevaPremi v2 database — RLS matrix & negative tests

> **Status:** DRAFT blueprint — awaiting founder approval. · **Date:** 21 May 2026
>
> Per-table SELECT / INSERT / UPDATE / DELETE intent + the negative tests
> to write (hard rule 1: every table ships an RLS policy and negative tests
> in the same PR). Companion to [tables](tables.md), [decisions](decisions.md).

## Global invariants (enforced at the DB, tested per release)

1. **RLS enabled on every table.** No exceptions.
2. **AI never silently writes** (hard rule 3): `ai_suggestions`,
   `ai_interactions`, `audit_log`, `share_attributions`, `revisions`,
   `moderation_actions`, `stage_transitions`, `rate_limit_counters` have
   **no `authenticated` INSERT/UPDATE/DELETE policy** — only the service
   role / SECURITY DEFINER triggers write. The agent never touches a
   domain table.
3. **Polymorphic attachments** (`media`, `reactions`, `comments`, `flags`,
   `endorsements`, `entity_tags`, `entity_relations`, `embeddings`,
   `impact_metrics`) gate every operation through
   `auth_can_see(entity_type, entity_id)` so visibility inherits the parent.
   Implementation: `auth_can_see` is **`STABLE SECURITY DEFINER`** (cached
   within a statement; bypasses recursive RLS) with a CASE per `entity_type`
   (the closed canonical set). Each polymorphic table carries **per-`entity_type`
   partial indexes** (e.g. `(entity_id) WHERE entity_type='content'`) so list
   queries hit a focused index, not a function-per-row scan. **High-volume feed
   reads avoid the function entirely**: feed counts come from denormalised
   counters on `content`/circles, and a detail page authorises its parent
   **once** then lists attachments by `(entity_type, entity_id)`. EXPLAIN
   target: index scan on `(entity_type, entity_id)`, no per-row `auth_can_see`
   in the hot path; a typed `*_visible` security view per entity type is the
   fallback for the heaviest joins.
4. **Non-custody** (hard rule 6): `wallets`, `transactions`,
   `subscriptions`, `donation_referrals` accept writes **only via stored
   procedure / webhook service role** — never a direct authenticated write.
5. **Append-only** tables (`audit_log`, `moderation_actions`, `revisions`,
   `stage_transitions`, `share_events`, `endorsements` revocation) have
   **no UPDATE/DELETE** policies; "revoke" = a new row / a timestamp set
   via the owning policy, never a DELETE.
6. **PII** (hard rule 10): raw PII columns are owner + editorial only;
   editorial reads that don't need raw PII go through `_safe`
   (`security_invoker`) views. `aadhaar_*`/`pan_*`/`bank_*` are
   pgsodium-encrypted.
7. **Helper fns** used in policies: `is_super_admin`, `is_content_admin`,
   `is_editorial`, `is_saathi_admin`, `is_verifier`,
   `is_verifier_for_category`, `can_moderate`, `get_user_tier`,
   `auth_can_see` (new).
8. **PII has no back doors** (see [decisions C7](decisions.md)): raw PII must
   not enter generic `jsonb`/text/transcript surfaces (`*.payload_jsonb`,
   `comments.body_md`, `media.transcript`, `utterances.*_text`, embedding
   source) unless classified with a retention + redaction policy; precise geo
   (`endorsements.geo_lat/lng`) is coarse/jittered for public reads or kept
   private. Enforced by the redaction lint + the PII negative tests below.

RLS shorthand: `anon` = unauthenticated · `auth` = any signed-in user ·
`owner` = `auth.uid()` matches the owning column · `mod` =
`can_moderate()`/editorial · `svc` = service/trigger only.

---

## Matrix (by cluster)

### 1 · Identity & preferences

| Table                                                                                 | SELECT                                                           | INSERT                  | UPDATE             | DELETE             |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------- | ------------------ | ------------------ |
| `profiles`                                                                            | anon+auth where `is_public` (suppressed minors hide name/avatar) | self (via auth trigger) | owner              | —                  |
| `profiles_i18n`                                                                       | mirror profile                                                   | owner                   | owner              | owner              |
| `stakeholder_members` (← `org_members`; organizations merged into `stakeholders`, E1) | entity members                                                   | entity owner/admin      | entity owner/admin | entity owner/admin |
| `user_preferences`                                                                    | owner                                                            | owner                   | owner              | —                  |
| `user_follows`                                                                        | owner (+ public follower counts via view)                        | owner                   | —                  | owner              |
| `user_interests`                                                                      | owner + super_admin                                              | svc (pg_cron)           | svc                | —                  |
| `digest_subscriptions`                                                                | owner + editorial; `_safe` view masks email                      | owner (or self-null)    | owner + editorial  | owner              |
| `notifications`                                                                       | owner                                                            | svc                     | owner (read_at)    | owner              |
| `invites`                                                                             | inviter + editorial                                              | inviter                 | inviter (revoke)   | —                  |
| `consent_receipts`                                                                    | subject + editorial                                              | subject/guardian        | subject (revoke)   | —                  |
| `reformed_actor_re_entries`                                                           | editorial/elders only                                            | editorial               | editorial          | —                  |

### 2 · Authority, roles & trust

| Table                   | SELECT              | INSERT                                   | UPDATE                          | DELETE |
| ----------------------- | ------------------- | ---------------------------------------- | ------------------------------- | ------ |
| `authority_credentials` | public where active | editorial/verifier                       | editorial (revoke/expire)       | —      |
| `platform_roles`        | self + super_admin  | super_admin                              | super_admin (revoke)            | —      |
| `endorsements`          | public              | owner (badge-gated for validate/amplify) | owner (revoke=set `revoked_at`) | —      |
| `user_trust_metrics`    | public (score)      | svc                                      | svc                             | —      |
| `outcome_verifications` | public              | verifier (reverse-COI trigger)           | verifier                        | —      |

### 3 · Location

| Table                                                                                                                              | SELECT             | INSERT/UPDATE | DELETE |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------- | ------ |
| `localities`, `localities_i18n`, `locality_relations`, `locality_disambiguations`, `planning_regions`, `locality_planning_regions` | public             | editorial     | —      |
| `locality_saturation_metrics`                                                                                                      | public (aggregate) | svc (pg_cron) | —      |

### 4 · Content core + sidecars

| Table                                            | SELECT                                                                                                    | INSERT                                 | UPDATE                                        | DELETE          |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------- | --------------- |
| `content`                                        | public where `visibility='public' AND moderation_state='visible' AND deleted_at IS NULL`; else author/mod | auth (author)                          | author + `can_moderate`                       | — (soft-delete) |
| `content_i18n`                                   | mirror content                                                                                            | author                                 | author                                        | —               |
| `problem_details`                                | mirror content                                                                                            | author                                 | author/assigned/editorial (status moves)      | —               |
| `idea_details`                                   | mirror content                                                                                            | author (parent must be public problem) | author/mod                                    | —               |
| `solution_details`                               | public where `workflow_state='active'`; else author/verifier/editorial                                    | author (draft)                         | author(draft)+verifier-for-category+editorial | —               |
| `inspiration_details`                            | public where `workflow_state='active'`; else author/editorial                                             | author                                 | author(draft/in_review)+editorial             | —               |
| `story_details`                                  | mirror content                                                                                            | author                                 | author/editorial                              | —               |
| `content_duplicate_suggestions`                  | author-of-either + mod                                                                                    | suggester + mod                        | mod                                           | —               |
| `content_features`                               | public                                                                                                    | `can_moderate`                         | —                                             | — (time-boxed)  |
| `retrospectives`                                 | public                                                                                                    | author/editorial                       | author/editorial                              | —               |
| `solution_template_steps`/`_edges`/`_step_types` | mirror parent solution (`_step_types` public)                                                             | author/editorial                       | author/editorial                              | author          |

### 5 · Cross-cutting attachments (all via `auth_can_see`)

| Table                    | SELECT                         | INSERT                                      | UPDATE                      | DELETE            |
| ------------------------ | ------------------------------ | ------------------------------------------- | --------------------------- | ----------------- |
| `media`                  | parent visibility              | parent author                               | — (immutable)               | parent author/mod |
| `reactions`              | public                         | owner                                       | —                           | owner             |
| `comments`               | where visible; author sees own | auth (rate-limited; reply-to-reply blocked) | author (15-min) + editorial | — (soft)          |
| `flags`                  | reporter + mod                 | anon+auth                                   | mod                         | —                 |
| `moderation_actions`     | target author + mod            | mod                                         | —                           | —                 |
| `revisions`              | author + mod                   | svc (trigger)                               | —                           | —                 |
| `entity_relations`       | both endpoints' visibility     | author/editorial                            | author/editorial            | author/editorial  |
| `share_events`           | entity author + mod            | anon+auth                                   | —                           | —                 |
| `share_attributions`     | self + super_admin             | svc                                         | —                           | —                 |
| `referral_clickthroughs` | entity author + mod            | anon+auth                                   | —                           | —                 |

### 6 · Taxonomy

| Table                           | SELECT        | INSERT/UPDATE                              | DELETE                  |
| ------------------------------- | ------------- | ------------------------------------------ | ----------------------- |
| `tags`, `tags_i18n`             | public        | content_admin (+ trigger auto-`suggested`) | —                       |
| `entity_tags`                   | mirror parent | parent author/editorial                    | parent author/editorial |
| `categories`, `categories_i18n` | public        | editorial                                  | —                       |
| `category_meta`                 | public        | super_admin                                | —                       |

### 7 · Stakeholders

| Table                                              | SELECT                                                                        | INSERT                     | UPDATE                                | DELETE                   |
| -------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------- | ------------------------------------- | ------------------------ |
| `stakeholders`                                     | public where verified; else creator/editorial; `_safe` view masks contact PII | auth (creator, unverified) | creator(unverified)+editorial         | —                        |
| `entity_stakeholders` (E3; content\|action_circle) | mirror parent + editorial                                                     | parent author/editorial    | creator/author/editorial              | creator/author/editorial |
| `office_holders` (E4; tenure)                      | public (who holds public office)                                              | editorial/forum            | editorial/forum (close term, new row) | —                        |
| `government_schemes`, `content_schemes`            | public                                                                        | editorial                  | —                                     |

### 8 · Action Circles

| Table                                                    | SELECT                            | INSERT                                           | UPDATE                         | DELETE              |
| -------------------------------------------------------- | --------------------------------- | ------------------------------------------------ | ------------------------------ | ------------------- |
| `action_circles`                                         | public where public; else members | auth (becomes leader; ≤3 trigger)                | leader/coordinator + editorial | —                   |
| `action_circle_members`                                  | members + public counts           | leader (invite) / self-join                      | leader                         | leader/self (leave) |
| `subprojects`, `milestones`, `tasks`, `circle_obstacles` | mirror circle                     | circle role                                      | circle role                    | circle lead         |
| `action_circle_problems`                                 | mirror circle                     | circle lead                                      | —                              | circle lead         |
| `impact_metrics`                                         | public                            | circle lead/verifier                             | verifier                       | —                   |
| `stage_transitions`                                      | public                            | svc (trigger)                                    | —                              | —                   |
| `missions` (← `campaigns`, E5)                           | public                            | owner/editorial                                  | owner/editorial                | —                   |
| `mission_governance`+P-P-N-C tables (E5, on `missions`)  | public (ledger)                   | mission lead/editorial; `government_cap_log` svc | lead/editorial                 | —                   |

### 9–10 · Local Circles, meetups & events

| Table                       | SELECT                                         | INSERT           | UPDATE         | DELETE         |
| --------------------------- | ---------------------------------------------- | ---------------- | -------------- | -------------- |
| `local_circles`             | public                                         | auth (host)      | host/editorial | —              |
| `local_circle_members`      | members + public count                         | self-join + host | host           | self/host      |
| `local_circle_meetups`      | mirror circle                                  | host             | host           | host           |
| `local_circle_meetup_rsvps` | self + host                                    | self             | self           | self/host      |
| `meeting_places`            | public (coarse); `_safe` masks address/contact | editorial/host   | editorial/host | —              |
| `events`                    | public where public; else host/editorial       | auth (host)      | host/editorial | host/editorial |
| `event_rsvps`               | self + host + public-event attendees           | self             | —              | self/host      |

### 11–13 · Learning, SevaLeaders, Saathi

| Table                                                                     | SELECT                                                                        | INSERT                 | UPDATE                                | DELETE |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------- | ------------------------------------- | ------ |
| `SwaVikas_tracks`/`_modules`                                              | public                                                                        | editorial              | editorial                             | —      |
| `SwaVikas_enrolments`/`_completions`/`_certifications`/`_mentor_pairings` | owner + editorial (certs public)                                              | owner/svc              | owner/editorial                       | —      |
| `certificates`                                                            | public verify via `verify_code` (PII-free view); holder + editorial full read | **svc only**           | editorial (revoke/expire)             | —      |
| `sevaleader_profiles`                                                     | public                                                                        | svc (pg_cron)          | svc                                   | —      |
| `sevaleader_availability`                                                 | public where available                                                        | owner                  | owner                                 | owner  |
| `saathi_interest_signals`                                                 | editorial + self; `_safe` view                                                | anon                   | —                                     | —      |
| `saathi_applications`                                                     | self + saathi_admin; `_safe` view                                             | self (submitted)       | self(withdraw) + SECURITY-DEFINER fns | —      |
| `saathi_assignments`                                                      | public                                                                        | editorial/forum        | editorial/forum                       | —      |
| `seva_hours_ledger`                                                       | owner + saathi_admin                                                          | saathi_admin/svc       | saathi_admin                          | —      |
| `saathi_cohorts*`, `governance_bodies*`, `kendras*`                       | public                                                                        | saathi_admin/editorial | saathi_admin/editorial                | —      |
| `saathi_care_pods`/`_checkins`/`_sabbaticals`                             | pod members + saathi_admin only                                               | members/saathi_admin   | members                               | —      |
| `youth_payouts`                                                           | self + finance-editorial; `_safe` masks pan                                   | svc                    | finance-editorial                     | —      |

### 14–16 · Help, Crisis, Mediation

| Table                      | SELECT                                                   | INSERT                                | UPDATE                                    | DELETE    |
| -------------------------- | -------------------------------------------------------- | ------------------------------------- | ----------------------------------------- | --------- |
| `help_articles`            | public where published                                   | editorial                             | editorial                                 | editorial |
| `feature_requests`         | public                                                   | requester                             | editorial (status/owner)                  | editorial |
| `feature_request_votes`    | public                                                   | self (one/user)                       | —                                         | self      |
| `feature_request_comments` | where visible                                            | author                                | author/editorial                          | — (soft)  |
| `accessibility_concerns`   | reporter + editorial                                     | auth/anon                             | editorial                                 | —         |
| `support_tickets`          | requester + support/editorial                            | requester                             | support/editorial (triage/assign/resolve) | —         |
| `support_ticket_messages`  | requester (non-internal, own ticket) + support/editorial | requester (reply) + support/editorial | author (15-min) / support                 | —         |
| `crisis_events`            | public                                                   | editorial                             | editorial                                 | —         |
| `crisis_helplines`         | public                                                   | editorial                             | editorial                                 | —         |
| `mediation_cases`          | parties (limited) + editorial/elders only                | editorial                             | editorial/mediator                        | —         |

### 17–18 · Money & commerce

| Table                                                                                          | SELECT                                                                                              | INSERT                   | UPDATE           | DELETE |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------ | ---------------- | ------ |
| `membership_tiers`                                                                             | public                                                                                              | super_admin              | super_admin      | —      |
| `wallets`, `transactions`, `subscriptions`                                                     | owner + platform admin                                                                              | **svc/stored-proc only** | svc              | —      |
| `entitlements`                                                                                 | owner + platform admin                                                                              | svc                      | svc              | —      |
| `sponsorships`                                                                                 | public (disclosure)                                                                                 | platform admin           | platform admin   | —      |
| `donation_referrals`                                                                           | donor + circle lead + platform admin                                                                | **svc/webhook only**     | svc              | —      |
| `webhook_events`                                                                               | svc                                                                                                 | svc                      | svc              | —      |
| commerce (`sevashop_*`, `patrons*`, `grant_*`, `digest_issues`, `solution_template_royalties`) | listing/order: buyer+seller+admin; SevaShop physical-order PII: buyer+fulfilment; grants: editorial | buyer/seller/svc         | seller/admin/svc | —      |

### 19–22 · Media/voice, awards, AI/obs, config

| Table                                                                                                                               | SELECT                                                    | INSERT                                            | UPDATE                        | DELETE |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------- | ----------------------------- | ------ |
| `conversations`, `utterances`, `intents`                                                                                            | owner + editorial                                         | owner/svc                                         | svc                           | —      |
| `solution_runs`/`_run_steps`/`_assignments`                                                                                         | circle members                                            | circle member; agent output→`ai_suggestions` only | human-accept fields by member | —      |
| editorial pipeline (`editorial_drafts`, `charter_classifier_blocks`, `slow_news_exceptions`, `social_publishes`)                    | editorial                                                 | editorial                                         | editorial                     | —      |
| `compass_corpus_items`/`_outputs`/`_audits`                                                                                         | corpus public; outputs/audits editorial                   | editorial                                         | editorial                     | —      |
| `charter_versions`                                                                                                                  | public                                                    | elders                                            | elders                        | —      |
| awards (`awards`, `_nominations`, `_peer_reviews`, `_anomaly_findings`, `micro_grants`)                                             | public (ledger; anomaly→editorial; micro_grant→recipient) | auth nominate / reviewer / svc                    | reviewer/editorial            | —      |
| `sevathons`/`_participants`/`_outputs`, `webinars`, `summits`                                                                       | public                                                    | host/editorial; self-join                         | host/editorial                | host   |
| `ai_suggestions`                                                                                                                    | editorial                                                 | **svc only**                                      | editorial (decide)            | —      |
| `editorial_inbox`                                                                                                                   | editorial                                                 | editorial                                         | editorial                     | —      |
| `ai_interactions`                                                                                                                   | editorial                                                 | **svc only**                                      | —                             | —      |
| `embeddings`                                                                                                                        | editorial                                                 | **svc only**                                      | svc                           | —      |
| `audit_log`                                                                                                                         | editorial                                                 | **svc/trigger only**                              | —                             | —      |
| `system_config`, `system_thresholds`, `rate_limit_policies`, `stage_slas`, `cta_overrides`, `ai_cost_limits`, `ai_suggestion_kinds` | auth read                                                 | super_admin/limits_admin/editorial                | same                          | —      |
| `rate_limit_counters`                                                                                                               | svc only                                                  | svc                                               | svc                           | —      |
| `seed_runs`, `no_ai_cadence_log`                                                                                                    | super_admin/editorial                                     | svc                                               | —                             | —      |

### 23 · v2.1 additions (intent only — full negatives land per-story)

Light RLS intent for cluster 23. Compliance-shaped: `points_ledger` is
append-only and **service-write only** (no held money — points, not rupees);
`partner_payouts` mirrors `youth_payouts` (PII `_safe` view, non-custodial
record); `affiliates`/`affiliate_referrals` carry **no upline/downstream
column** (single-level, anti-MLM — [decisions Part D](decisions.md)).

| Table                      | SELECT                                       | INSERT                     | UPDATE                      | DELETE        |
| -------------------------- | -------------------------------------------- | -------------------------- | --------------------------- | ------------- |
| `points_ledger`            | owner + platform admin                       | **svc/stored-proc only**   | —                           | —             |
| `seva_commitments`         | committer + circle lead + editorial          | committer                  | committer (withdraw) / lead | —             |
| `claims`                   | claimant + editorial                         | claimant                   | editorial (approve/reject)  | —             |
| `content_providers`        | public where verified; provider + editorial  | editorial                  | provider (own) + editorial  | —             |
| `revenue_share_agreements` | party (provider) + finance-editorial         | editorial                  | editorial (both-party)      | —             |
| `partner_payouts`          | party + finance-editorial; `_safe` masks pan | **svc only**               | finance-editorial           | —             |
| `promo_codes`              | editorial (codes are semi-secret)            | editorial                  | editorial                   | —             |
| `promo_code_redemptions`   | redeemer + editorial                         | **svc/stored-proc only**   | —                           | —             |
| `affiliates`               | self + editorial                             | self (enroll)              | self / editorial            | —             |
| `affiliate_referrals`      | affiliate + editorial                        | **svc only** (attribution) | —                           | —             |
| `promotions`               | public (paid-placement disclosure)           | editorial                  | editorial                   | editorial     |
| `membership_addons`        | public (catalog)                             | super_admin                | super_admin                 | —             |
| `yatras`                   | public                                       | host/editorial             | host/editorial              | host          |
| `yatra_participants`       | participant + host + editorial               | self (join)                | host / self                 | self (cancel) |

---

## PII surface register (catalog-complete; per [decisions C7](decisions.md))

Every generic `jsonb`/text/transcript/geo surface, its `pii_class`, and the
redaction path. New surfaces inherit the rule (no migration).

| Surface                                   | pii_class                 | Rule / redaction path                                                                     |
| ----------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| `ai_suggestions.payload_jsonb`            | may-contain               | classified per `kind`; PII-bearing kinds (voice intake) redact on display; editorial-only |
| `ai_interactions` (token counts/hashes)   | none                      | inputs/outputs stored as hashes, never raw PII                                            |
| `audit_log.payload_jsonb`                 | may-contain               | trust-event diffs; PII keys redacted; editorial-only; 12-mo archive                       |
| `notifications.payload`                   | may-contain               | owner-only; no PII beyond what the owner already sees                                     |
| `webhook_events.payload`                  | contains (provider)       | service-only; 90-day retention then purge; never surfaced to users                        |
| `transactions.metadata`                   | may-contain               | owner + platform-admin; provider refs only, no card/bank PII                              |
| `partner_payouts` (pan_last4 + metadata)  | structured + may-contain  | finance-editorial; `_safe` masks pan; metadata = provider payout refs only, no bank PII   |
| `comments.body_md`                        | user-authored             | moderation + redaction lint on display                                                    |
| `media.transcript`                        | user-authored             | a11y text; PII-classified; private when parent is private                                 |
| `utterances.raw_text`/`transcript_text`   | contains (voice)          | owner + editorial; `private-evidence`/`ai-artifacts`; raw-audio retention policy          |
| `endorsements.geo_lat/lng`                | precise-geo               | coarsened/jittered for public reads, or private + consent-gated                           |
| `crisis_events.*_i18n`                    | editorial                 | non-UGC editorial copy; no personal PII                                                   |
| `support_tickets.body_md`                 | user-authored (sensitive) | requester + support/editorial; conduct/safety redacted on export; `data_request` = DPDP   |
| `support_ticket_messages.body_md`         | user-authored (sensitive) | requester sees non-internal; support all; redaction lint on display                       |
| `intents.slots_jsonb`                     | contains (voice)          | extracted entities from utterances; owner + editorial; same retention as `utterances`     |
| `solution_runs.inputs_jsonb`              | may-contain               | run inputs; circle-members + editorial; redact PII keys; no raw PII persisted             |
| `solution_runs.summary_md`                | may-contain               | agent run summary; circle-members + editorial; redaction lint on display                  |
| `mediation_cases.platform_status_changes` | contains (sensitive)      | dispute audit trail; editorial/elders only; never public; mediation retention policy      |

Enforcement: the redaction lint (CLAUDE.md) scans these columns; `_safe`
views cover the structured-PII tables; the PII negative tests below assert no
raw leak through any of them.

## Negative tests to write (must FAIL before code, FAIL-to-act after)

Grouped and **ID'd (NT-#)**; each becomes a pgTAP or TS-level assertion —
the hard-rule-1 backbone. **Coverage rule:** every create-now table maps to
≥1 NT below (the matrix rows name the policy; the Phase-C PR for each table
adds its own row-level negatives). Grouped on-ship clusters (commerce,
awards, governance overlay) ship explicit policies + NTs in the PR that
creates them — "commerce (`sevashop_*`)" is a placeholder here, not a
final RLS design.

**Polymorphic visibility (`auth_can_see`)**

- NT-0a: reading a `reaction`/`comment`/`media`/`endorsement` whose parent
  `content` is `private`/`hidden` and not the viewer's → denied (inherits
  parent visibility).
- NT-0b: an `entity_tags`/`entity_relations` row pointing at an entity the
  viewer cannot see never appears in a list → asserted on results + EXPLAIN.

**Anonymous / unauthenticated**

- anon INSERT into `content` / `comments` / `reactions` / `action_circles`
  / `endorsements` → denied.
- anon SELECT of a `private`/`under_review` `content` row → denied.
- anon SELECT of `saathi_applications` / `mediation_cases` / PII columns →
  denied (and `_safe` view returns redacted).

**Cross-user**

- user A UPDATE/DELETE user B's `content` / `profile` / `comment` /
  `reaction` → denied.
- user A votes twice on one `feature_request` → denied (composite PK).
- user A reads user B's `user_preferences` / `notifications` /
  `wallets` → denied.

**AI / agent (hard rule 3)**

- `authenticated` INSERT into `ai_suggestions` → denied (svc only).
- any role INSERT/UPDATE into `ai_interactions` / `audit_log` /
  `embeddings` other than svc → denied.
- a solution-run agent output writing directly to `content` → denied
  (must land in `ai_suggestions`).

**Moderation scope**

- a `moderator` scoped to locality=Auroville hiding a Mumbai `content`
  row → denied.
- a Hindi-scoped moderator acting on a Tamil-`source_lang` row → denied.
- non-`super_admin` granting a `platform_role` → denied.

**Trust integrity**

- endorser setting their own `endorsements.weight` (tamper) → denied
  (weight server-computed; only editorial override is audited).
- `outcome_verifications` by a verifier who previously endorsed the circle
  → denied (reverse-COI trigger).
- DELETE of an `endorsements` row (instead of revoke) → denied.

**Support / grievance**

- NT-sup-a: a non-owner, non-support user reading another user's
  `support_tickets` row or its messages → denied.
- NT-sup-b: a requester reading an `internal=true` `support_ticket_messages`
  row on their own ticket → denied (internal notes hidden).
- NT-sup-c: a requester setting `assigned_to`/`status`/`resolution_md` on their
  own ticket → denied (support/editorial only).

**Certificates**

- NT-cert-a: anon reading the PII-free verify view via `verify_code` →
  allowed; the same anon reading the **full `certificates` row** → denied.
- NT-cert-b: a non-holder, non-editorial user reading another user's full
  `certificates` row → denied.
- NT-cert-c: `authenticated` INSERT into `certificates` → denied
  (service / issuer-function only).

**Append-only**

- UPDATE/DELETE on `audit_log` / `moderation_actions` / `revisions` /
  `stage_transitions` / `share_events` → denied.

**Non-custody (hard rule 6)**

- `authenticated` direct INSERT/UPDATE into `transactions` / `wallets` /
  `donation_referrals` → denied (stored-proc/webhook only).

**Structural triggers**

- inserting a 4th `leader` into `action_circle_members` → denied (≤3).
- a reply to a reply in `comments` (2-level) → denied.
- `idea_details` whose `parent_problem_id` is not a public `problem` →
  denied.
- relaxing a `system_thresholds` row for a `sensitive` category below the
  global floor → denied (guard trigger).

**Workflow gates**

- author moving `solution_details.workflow_state` straight `draft→active`
  (skipping review) → denied.
- non-verifier-for-category approving a solution in another domain →
  denied.

**PII**

- non-owner non-editorial SELECT of `saathi_applications.aadhaar_last4` /
  `meeting_places.address` / `youth_payouts.pan_last4` → denied; the
  `_safe` view returns the redacted form.
- a log/export emitting a raw PII column → fails the redaction lint.

Every `[on-ship]` table from [migration-map](migration-map.md) brings its
own negative tests in the PR that creates it; the list above is the
create-now baseline.
