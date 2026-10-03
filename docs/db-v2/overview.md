# SevaPremi v2 database — overview & freeze contract

> **Status:** DRAFT blueprint — awaiting founder approval. No SQL until
> approved. · **Date:** 21 May 2026 · **Owner:** ajay@10xgrowth.com
>
> Part of the v2 freeze blueprint:
> [decisions](decisions.md) · [erd](erd.md) · [tables](tables.md) ·
> [migration-map](migration-map.md) · [rls-matrix](rls-matrix.md) ·
> [storage-r2-map](storage-r2-map.md) · [freeze-checklist](freeze-checklist.md).
> Plan: [`.claude/plans/db-v2-freeze-blueprint.md`](../../.claude/plans/db-v2-freeze-blueprint.md).

---

## 1. Why v2

The schema grew organically across 33 migrations (24 Apr → 20 May 2026) on
the unified `posts`-shell model. It works, but it has drifted:

- **Three tagging styles.** Free-form `text[]` arrays
  (`posts.tags`, `solution_details.applicable_categories`,
  `help_articles.persona_tags`, …), a canonical lookup (`tag_registry`,
  used by _only_ `posts.tags`), and free-text / CHECK categories
  (`problem_details.category` with no FK, `stakeholders.category` A–J,
  `crisis_events.category`). Filtering one entity does not transfer to
  another.
- **~8 divergent lifecycle enums.** `inspiration.verification_status`
  (draft/in_review/verified/rejected) vs `solution.status`
  (…+retired); `posts.moderation_status` (…+under_review) vs
  `feature_request_comments.moderation_status` (no under_review);
  `post_duplicate_suggestions.status` (open/…) vs `ai_suggestions.status`
  (pending/…); `events.visibility` (public/members_only) vs
  `posts.visibility` (public/unlisted/private); three different
  terminal-state names (`archived` / `retired` / `rejected`) for the same
  "this is done" concept.
- **Whole domains have zero tables.** Action Circles, Local Circles,
  Learning/SwaVikas, Endorsements, Authority Badges, Trust metrics, Saathi
  _assignments_ (only applications exist), voice intake, mediation, awards,
  commerce, the media house — all are roadmap-committed and unmodelled.

v2 is a **clean-slate redesign, frozen for 12 months**: one tagging system,
one lifecycle vocabulary, one cross-cutting infra for media / reactions /
comments / endorsements / i18n / moderation, and forward coverage for a
full year of roadmap so we do not pay a migration tax every sprint.

## 2. Goals (priority order)

1. **Honour every `CLAUDE.md` hard rule.** RLS-first, typed end-to-end, AI
   never silently writes, column-level PII, non-custody, i18n sidecars,
   observability split, persona-aware + help anchors.
2. **Simplify** — collapse the three tagging styles into one, the ~8
   lifecycle enums into a uniform vocabulary, and five content types into
   one polymorphic core.
3. **Uniform filterability** — one facet model applied to every listable
   entity.
4. **Anticipate 12 months** — the roadmap lands with no schema migration.

## 3. What "simplify" means here

**Fewer mechanisms, not fewer tables.** Eight roadmap domains have no
tables today; v2 covers them, so the _total_ table count rises (~43 →
~133, after the 22 May 2026 red-team additions). The simplification is qualitative:

| Today                                                               | v2                                                                                               |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 3 tagging styles                                                    | 1 (`tags` + `entity_tags` + facets)                                                              |
| ~8 lifecycle enums                                                  | 1 uniform `lifecycle_state` vocabulary + a small set of typed sub-states                         |
| `post_*` infra bolted to posts only                                 | polymorphic `media` / `reactions` / `comments` / `flags` / `endorsements` reused by every entity |
| per-table `*_history`                                               | one `revisions` table                                                                            |
| would-be `saathi_certificates` + `SwaVikas_certifications`          | one `certificates` registry                                                                      |
| would-be `founding_elders` + `youth_cohort` + `local_leaders_forum` | one `governance_bodies` + members                                                                |

A reader who learns _one_ of these patterns understands _all_ of its uses.
That is the simplification that matters for a solo builder.

## 4. Design principles

### 4.1 The `CLAUDE.md` hard rules, as schema invariants

- **RLS-first.** Every table ships an RLS policy and a planned negative
  test ([rls-matrix](rls-matrix.md)). No public writes without a policy.
- **Typed end-to-end.** Zod in `packages/validators` shared client/server.
  Enum value sets are declared once in validators and mirrored as CHECK
  constraints.
- **AI never silently writes.** All agentic writes land in
  `ai_suggestions` and require a human-accept. No `authenticated` INSERT
  policy on `ai_suggestions` / `ai_interactions` / `audit_log` — service
  role + SECURITY DEFINER triggers only (this is already how the live DB
  enforces it; v2 keeps it).
- **PII is column-level.** `phone`, `email`, `full_address`,
  `precise_geo`, `aadhaar_last4`, `pan_last4`, `bank_account_last4`, `dob`
  are PII. `aadhaar_*`/`pan_*`/`bank_*` encrypted with pgsodium. Every PII
  column ships a `redact_*()` function + a `_safe` (`security_invoker`)
  view. (v2 closes today's gaps: `redact_phone`, `redact_aadhaar_last4`,
  and `_safe` views for the Saathi and stakeholder tables.)
- **PII has no back doors.** Raw PII must not land in generic `jsonb`/text
  payloads (`ai_suggestions.payload_jsonb`, `webhook_events.payload`,
  `notifications.payload`), free text (`comments.body_md`), transcripts/ASR
  (`media.transcript`, `utterances.raw_text`/`transcript_text`), or embedding
  source text — unless classified with a retention + redaction policy.
  Precise geo (`endorsements.geo_lat/lng`, `precise_geo`) is coarsened/jittered
  for public display or kept private and consent-gated. See
  [decisions C7](decisions.md).
- **Non-custody.** `wallets` / `transactions` / `subscriptions` are for
  SevaPremi's own membership revenue only. Donations are _recorded_ via
  `donation_referrals`, never held.
- **i18n sidecars.** UGC translations go to `*_i18n` tables; never
  overwrite the source. `source = human | machine`.
- **Observability split.** Trust-relevant state changes → append-only
  `audit_log`. Every LLM call → `ai_interactions`. Never double-log;
  page-views/clicks go to PostHog, never the DB.
- **Persona-aware + help.** Listable entities expose persona-relevance as
  a facet; novel terms render in `<HelpAnchor>` backed by `help_articles`.

### 4.2 Polymorphism policy (so we keep type-safety)

The `posts` ADR deliberately rejected pure-JSONB polymorphism. v2 keeps
that discipline with three tiers:

1. **Typed core.** `content` + real sidecar columns with real CHECK
   constraints — never JSONB-for-everything.
2. **Attachments over a single parent (`content`).** `content_i18n`,
   problem/idea/solution/story/inspiration `_details` — cheap RLS,
   inherit the parent's visibility.
3. **Cross-entity attachments over a closed `entity_type` enum.**
   `media`, `reactions`, `comments`, `flags`, `endorsements`, `follows`,
   `entity_tags`, `entity_relations`, `revisions`, `stage_transitions`,
   `impact_metrics`, `embeddings`, `audit_log`. Guarded by a CHECK on
   `entity_type` + an `auth_can_see(entity_type, entity_id)` SQL function
   used in RLS.
4. **Uniform registries** with a `kind` discriminator + typed columns +
   sparing `metadata jsonb`: `certificates`, `consent_receipts`,
   `governance_bodies`, `seva_hours_ledger`, `webhook_events`.

### 4.3 Freeze-compatibility patterns

- **`formula_version`** on every computed score (`user_trust_metrics.score`,
  `endorsements.weight`) — re-tuning is a recompute, never a migration.
- **Config / threshold / SLA tables** for every tunable: `system_config`,
  `system_thresholds`, `rate_limit_policies`, `stage_slas`,
  `cta_overrides`, `ai_cost_limits`.
- **Closed enums frozen _wide_.** Enumerate the full 12-month value set now
  (e.g. `ai_suggestions.kind` ≈ 18 values; `authority_credentials.kind`
  including `verified_mediator` / `verified_chartered_accountant` /
  `verified_ecologist`). Open-ended sets (tags, places) use lookup tables,
  never enums.
- **`(bucket, object_key, visibility)` storage triple** everywhere — never
  a full Supabase URL. The later R2 cutover is then a config swap, not a
  migration. See [storage-r2-map](storage-r2-map.md).
- **Forward tables modelled now.** Every roadmap entity is fully specified
  in [tables](tables.md). Per the **core-freeze decision (21 May 2026)**, the
  existing + ~33 near-term tables are created in the cutover and each isolated
  forward-domain table is created additively when its feature ships — either
  way no _existing_ table is altered. Create-now vs on-ship is recorded
  per-table in [migration-map](migration-map.md) Part 3.

## 5. The freeze contract

**Frozen for 12 months (21 May 2026 → ~21 May 2027):**

- No `ALTER TABLE` that changes/drops a column, changes a type, or
  narrows a constraint on an existing table.
- No data backfill forced by a schema change.
- No new enum _value_ that requires editing a CHECK constraint — which is
  why closed enums are frozen wide and unstable sets are lookup tables.
- No new column to satisfy a roadmap feature — the columns exist now (or
  the tunable lives in a config table / `metadata jsonb`).

**Always allowed (does not break the freeze):**

- INSERT/UPDATE/DELETE of _data_ (including seeding config/threshold rows).
- New rows in lookup/registry tables (`tags`, `governance_bodies`,
  `membership_tiers`, `system_config`, …).
- New indexes (performance is not frozen).
- New `redact_*` functions, `_safe` views, RLS policy refinements that
  _tighten_ access.
- Creating a brand-new, isolated table for a brand-new domain — **core-freeze
  is the chosen model (decided 21 May 2026)**, so this is purely additive: no
  FK from an existing table changes, no existing table is altered. The
  create-now vs on-ship split is recorded per-table in
  [migration-map](migration-map.md) Part 3.

**Acceptance test for every design choice** ([freeze-checklist](freeze-checklist.md)
walks all of them): _"Can the next 12 months of roadmap features land
without altering an existing table or backfilling?"_ If not, the design
moves the variability into a config table, a `metadata jsonb`, a
`formula_version`, or a wide-frozen enum.

**Revisit triggers** (would re-open the freeze early): a regulatory change
(DPDP rule update) forcing a new mandatory PII shape; a pivot that
invalidates the content core; crossing 10× the modelled scale such that a
denormalisation is unavoidable.

## 6. Reading order

1. **This doc** — goals, principles, the contract.
2. [decisions](decisions.md) — the 8 locked forks + the resolved defaults,
   each with rationale + _why it survives a freeze_.
3. [erd](erd.md) — the entity map, by cluster.
4. [tables](tables.md) — the full per-table catalog.
5. [migration-map](migration-map.md) — old 43 → new; merged / renamed /
   dropped; backfill notes. _(Phase B — after model approval.)_
6. [rls-matrix](rls-matrix.md) — per-table CRUD + negative tests. _(Phase B.)_
7. [storage-r2-map](storage-r2-map.md) — storage columns → bucket /
   visibility / key. _(Phase B.)_
8. [freeze-checklist](freeze-checklist.md) — roadmap walk + go/no-go.
   _(Phase B.)_

## 7. Non-goals (explicitly out of scope for this freeze)

- **The R2 client + backfill.** This freeze only makes storage columns
  provider-agnostic. The cutover is a follow-on prompt.
- **Swapping the search engine.** Postgres FTS + pgvector stays
  (`pending-decisions.md` default). Typesense/Meili remain a
  latency-triggered future decision.
- **Realtime WebSockets.** Poll + `revalidateTag` stays the default.
- **Writing any SQL / Drizzle / migration.** Phase C, after the blueprint
  is approved.
