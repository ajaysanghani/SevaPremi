# Plan — SevaPremi v2 database freeze (blueprint)

> **Status:** DRAFT — awaiting founder review. Blueprint only; **no SQL,
> Drizzle, or migrations** until this plan and the model + table catalog
> are approved.
> **Date:** 21 May 2026 · **Owner:** ajay@10xgrowth.com
> **Deliverables live in:** `docs/db-v2/` (8 docs) + this plan.

---

## 1. Objective

Redesign SevaPremi's database **clean-slate** and **freeze it for 12
months** — zero schema migrations for a full year of roadmap. Four goals,
in priority order:

1. Honour every hard rule in `CLAUDE.md` (RLS-first, typed end-to-end, AI
   never silently writes, column-level PII, non-custody, i18n sidecars,
   observability split, persona-aware + help anchors).
2. **Simplify** today's schema — collapse 3 tagging styles into 1, ~8
   divergent status/moderation enums into a uniform lifecycle vocabulary,
   and 5 content types into one polymorphic core.
3. Make every listable entity **uniformly filterable** (one facet model).
4. Anticipate 12 months of roadmap so **no migration is needed**.

**"Simplify" does not mean "fewer tables."** Eight roadmap domains
(Action Circles, Local Circles, Learning, Solvers, Authority Badges,
Endorsements, Trust metrics, Saathi assignments, plus voice, mediation,
awards, commerce, media) have **zero** tables today. v2 covers them all,
so total table count _grows_. Simplification is measured in **fewer
distinct mechanisms**: one tagging system, one media pipeline, one
reaction/endorsement/comment/flag infra, one i18n pattern, one audit/AI
split, one config family — instead of re-implementing each per type.

## 2. Method (meta-decisions, already locked by founder)

- **Clean-slate v2.** Design the ideal schema from first principles, then
  produce a data-migration map from today's tables (`migration-map.md`).
- **Blueprint-first.** Design docs + ERD + decision log only. No SQL until
  the blueprint is approved.
- **Structural forks decided up front** (the 8 below).
- **R2 is a separate cutover.** This freeze only makes storage columns
  provider-agnostic — `(bucket, object_key, visibility)`, never full
  Supabase URLs. The R2 client + backfill is a follow-on prompt.

## 3. What exists today (summary; precise inventory → `migration-map.md`)

The **real** shipped schema (33 migrations, 20260424→20260520) is built on
the unified **`posts` shell + typed sidecars** model from
`docs/expert-review-posts-architecture.md` — _not_ the separate-tables
sketch in the older `docs/data-model.md`. The live subsystems are roughly:

- **Posts core** (~20 tables): `posts`, `post_i18n`, `post_media`,
  `post_reactions`, `post_share_events`, `share_attributions`,
  `post_flags`, `post_moderation_actions`, `post_revisions`,
  `moderator_roles`, `post_features`, `rate_limit_policies`,
  `rate_limit_counters`, `user_interests`, `seed_runs`,
  `post_duplicate_suggestions`, `tag_registry`, `system_thresholds`,
  `category_meta`, `problem_details`, `solution_details`.
- **Identity**: `profiles` (+ avatar, personas[]), service accounts.
- **Stakeholders**: `stakeholders` (+ jurisdiction_scope, family_role,
  logo_url), CSV-import sidecar.
- **Saathi**: interest signals, applications (PII) + state machine,
  documents bucket, completion state machine, roster view.
- **Help / feature-requests**: `help_articles`, `feature_requests` (+ votes,
  comments).
- **Events**: `events`, `events_rsvps`.
- **Observability / P2 foundations**: inbox metrics, reactions+audit, PII
  redaction (`*_safe` views, `redact_*` fns), evergreen crisis helplines.

A parallel agent is finalising the exact table/enum/RLS/bucket inventory;
`migration-map.md` will be built against its output. Nothing is dropped
without justification there.

## 4. The freeze strategy (the intellectual core)

A 12-month roadmap with ~100 features cannot become ~250 single-purpose
tables. The freeze survives by leaning on **generic abstractions** plus
the freeze-compatibility patterns below.

### 4a. Generic abstractions (the simplifiers)

| Instead of N per-type tables…                                   | …one table                                                     |
| --------------------------------------------------------------- | -------------------------------------------------------------- |
| problems / ideas / solutions / stories / inspirations / news    | **`content`** + typed sidecars (`*_details`)                   |
| post_tags / problem_tags / category arrays / tag_registry       | **`tags`** (+ `tags_i18n`) + polymorphic **`entity_tags`**     |
| post_media / circle_media / event_media                         | **`media`** (polymorphic, a11y-checked)                        |
| post_reactions / circle_reactions                               | **`reactions`** (polymorphic; like/verify/save/share)          |
| post_comments / circle_comments                                 | **`comments`** (polymorphic, flat + 1 reply)                   |
| post_flags / circle_flags                                       | **`flags`** (polymorphic, private)                             |
| post_relations / problem_relations                              | **`entity_relations`** (typed edges)                           |
| post_endorsements only                                          | **`endorsements`** (polymorphic, weighted, revocable)          |
| per-table `*_history`                                           | **`revisions`** (polymorphic edit history)                     |
| saathi_certificates / academy_certifications                    | **`certificates`** (`kind`-discriminated, polymorphic subject) |
| founding_elders / youth_cohort / local_leaders_forum / councils | **`governance_bodies`** + `governance_body_members`            |
| POCSO / beneficiary / story consent                             | **`consent_receipts`** (`purpose`-discriminated)               |
| seva-hours / youth-hours                                        | **`seva_hours_ledger`** (one ledger)                           |
| Razorpay/Bhashini webhooks                                      | **`webhook_events`** (`source`+`event_id` unique)              |
| per-entity stage logs                                           | **`stage_transitions`** (polymorphic)                          |
| per-mission KPIs                                                | **`impact_metrics`** (polymorphic subject)                     |
| per-subject vectors                                             | **`embeddings`** (polymorphic, pgvector)                       |
| follows scattered                                               | **`follows`** (polymorphic)                                    |
| trust-relevant change logs                                      | **`audit_log`** (polymorphic, append-only, partitioned)        |

**Polymorphism policy** (so we don't lose the type-safety the posts ADR
fought for):

- **Content core stays typed.** `content` + real sidecar columns with real
  CHECK constraints — never JSONB-for-everything.
- **Attachments to content are polymorphic over a _single_ parent
  (`content`).** Cheap RLS — inherit visibility from the parent row.
- **Cross-entity attachments** (reactions/comments/endorsements/follows
  that also target circles, events, profiles) are polymorphic over a
  **closed `entity_type` enum**, guarded by a CHECK + an
  `auth_can_see(entity_type, entity_id)` SQL function used in RLS.
- **Uniform registries** (`certificates`, `consent_receipts`,
  `governance_bodies`, `seva_hours_ledger`, `webhook_events`) use a `kind`
  discriminator + a small typed column set + a sparing `metadata jsonb`.

### 4b. Freeze-compatibility patterns

- **`formula_version` columns** on every computed score
  (`user_trust_metrics.score`, `endorsements.weight`) so re-tuning a
  formula is a code + recompute, never a migration.
- **Config / threshold / SLA _tables_** for every tunable: `system_config`,
  `rate_limit_policies`, `stage_slas`, `cta_overrides`, `ai_cost_limits`,
  `system_thresholds`. Editorial/ops change values at runtime.
- **Closed enums frozen _wide_.** Where the set is genuinely stable but
  will grow inside 12 months (e.g. `ai_suggestions.kind` ≈ 18 values,
  `authority_credentials.kind` incl. P2 additions `verified_mediator` /
  `verified_chartered_accountant` / `verified_ecologist`,
  subproject kinds, endorsement kinds) — enumerate the _full_ 12-month set
  now. Where the set is open-ended (tags, places), use a lookup table.
- **Forward tables modelled now, created additively on-ship (core-freeze).**
  Every 12-month-roadmap entity (awards, mediation, P-P-N-C caps, academy,
  vastra, patrons, compass corpus, charter versions, outcome verifications) is
  fully specified in this blueprint and created — with its RLS + negative
  tests — in the PR that ships its feature. A brand-new table with no FK from
  an existing table is purely additive, so it never breaks the freeze.
- **`*_i18n` sidecar pattern is uniform** across every UGC entity.
- **`(bucket, object_key, visibility)` storage triple** everywhere — R2
  cutover becomes a config swap.

## 5. Locked structural decisions (do not re-open)

1. **Polymorphic content core** — `content` (problem/idea/solution_template
   /story/inspiration/news) + typed `*_details` sidecars; reactions,
   comments, media, tags, i18n, moderation, flags, share attach once.
2. **Two separate circle families** — `action_circles` (project mgmt /
   missions; members, subprojects, milestones, tasks, obstacles) and
   `local_circles` (neighbourhood meetups / SevaMilan; memberships +
   `local_circle_meetups` with its own RSVP path + `meeting_places`).
3. **Unified taxonomy + polymorphic join** is the _one_ filter mechanism —
   `tags` registry + `entity_tags` + typed facets.
4. **Authority badges are a closed enum** (~10 + the 3 P2 additions),
   domain-scoped via `scope`.
5. **Preferences normalized** — `user_preferences` (typed cols + sparing
   `extras` jsonb), `user_follows`, `user_interests` (computed nightly),
   `digest_subscriptions`.
6. **CTA engine hybrid** — typed code defaults (`apps/web/lib/cta/registry.ts`,
   snapshot-tested) + optional `cta_overrides` table.
7. **pgvector embeddings now** — polymorphic `embeddings` (content / tags /
   profiles). Search = Postgres FTS + pgvector, no external engine.
8. **Storage provider-agnostic** — `(bucket, object_key, visibility)`,
   never Supabase URLs.

## 6. Resolved open decisions (Step 6 — recommended defaults)

Each lands in `decisions.md` with full rationale + freeze rationale. Drawn
from `docs/pending-decisions.md` defaults:

- **Mission vs Action Circle vs Subproject** → the **Action Circle is the
  mission unit**; subprojects hang under it (closed-enum 8 kinds);
  "Mission Action Circle" (District+ scope, P-P-N-C governance) is a
  **sidecar + flags** on `action_circles`, not a separate entity. Optional
  lightweight `campaigns` parent only when multiple circles must roll up.
- **"Seva Milan" branding** → umbrella brand for in-person gatherings.
  One-offs = `events`; recurring circle sessions = `local_circle_meetups`;
  both surface under one UI.
- **Trust-score & endorsement-weight** → ship `pending-decisions.md`
  default formulas behind a `formula_version` column.
- **Stage SLAs** → `stage_slas` table now, values null until configured.
- **Comment depth** = flat + 1 reply. **Personas** = multi-select.
  **Bhashini** = hybrid (pre-translate editorial; on-demand-cached UGC).
- **Verifier sourcing** (decided): AI screens → any verified domain Expert
  _or_ editorial signs off.

## 7. The v2 model — subsystem map (proposed catalog skeleton)

Full per-column detail → `tables.md`. Altitude here = cluster + table +
one-liner. **[fwd]** = forward table modelled now, created additively on-ship (core-freeze).

**0 · Extensions & conventions** — pgvector, postgis, pgsodium, pg_trgm,
pg_cron. Conventions: uuid PK, created/updated_at, soft-delete, slug on
public entities, storage triple, `formula_version`, `*_i18n` sidecars.

**1 · Identity & preferences** — `profiles` (personas[], primary_locality,
is_under_18, guardian_id, identity_suppressed, consent_jsonb),
`profiles_i18n`, `organizations`, `org_members`, `user_preferences`,
`user_follows`, `user_interests`, `digest_subscriptions`, `notifications`,
`invites`, `share_attributions`, `consent_receipts`,
`reformed_actor_re_entries` [fwd].

**2 · Authority, roles, trust** — `authority_credentials` (closed-enum
kinds), `user_trust_metrics` (formula*version), `platform_roles` (super/
content_admin/moderator-scoped/limits_admin), `endorsements` (polymorphic,
weighted, revocable), `outcome_verifications` [fwd]. Tiers are \_derived*
(`get_user_tier()`), not stored.

**3 · Location** — `localities` (9-layer enum, parent_id, path[],
canonical_url_path UNIQUE, lgd_code, aliases[], pincodes[], center/boundary
geography, osm_admin_level, archetype, is_emergent_site), `localities_i18n`,
`locality_relations` (DAG), `locality_disambiguations`, `planning_regions`,
`locality_planning_regions`, `locality_saturation_metrics` [fwd].

**4 · Content core** — `content` + `content_i18n`; sidecars
`problem_details`, `solution_details`, `idea_details`, `story_details`,
`inspiration_details`; `solution_template_steps` + `solution_template_edges`

- `solution_template_step_types` (DAG executor) [fwd];
  `solution_runs` + `solution_run_steps` + `solution_run_step_assignments`
  [fwd]; `content_duplicate_suggestions`, `content_features`, `retrospectives`.

**5 · Cross-cutting attachments** (polymorphic) — `media`, `reactions`,
`comments`, `flags`, `moderation_actions`, `revisions`, `entity_relations`,
`share_events`.

**6 · Taxonomy & facets** — `tags`, `tags_i18n`, `entity_tags`,
`categories` (hierarchical, i18n), `category_meta`. Causes modelled as a
reserved tag category.

**7 · Stakeholders** — `stakeholders`, `stakeholder_kinds`,
`content_stakeholders` (relation: responsible/contributor/affected/
supporter), `government_schemes` [fwd], `content_schemes` [fwd].

**8 · Action Circles** — `action_circles` (status lifecycle, nullable
solution/problem anchor, ≤3 changeleaders via members + denorm count),
`action_circle_members`, `action_circle_problems` (M:N), `subprojects`
(8 kinds), `milestones`, `tasks`, `circle_obstacles`, `impact_metrics`,
`stage_transitions`; governance overlay [fwd] `action_circle_governance`
(P-P-N-C), `ppnc_participation`, `government_cap_log`, `ppnc_exits`,
`og_dataset_references`, `government_collaboration_log`,
`election_window_blackouts`; optional `campaigns` [fwd].

**9 · Local Circles & SevaMilan** — `local_circles`, `local_circle_members`,
`local_circle_meetups`, `local_circle_meetup_rsvps`, `meeting_places`,
`kendras` [fwd], `kendra_activation_criteria` [fwd].

**10 · Events** — `events`, `event_rsvps` (+ attended_at), `sevathons` [fwd],
`sevathon_participants` [fwd], `sevathon_outputs` [fwd], `webinars` [fwd],
`summits` [fwd].

**11 · Learning (Academy / SwaVikas / SevaYatra)** — `academy_tracks`
[fwd], `academy_modules` [fwd], `academy_enrolments` [fwd],
`academy_completions` [fwd], `academy_certifications` [fwd],
`academy_mentor_pairings` [fwd]. (Certificates → unified `certificates`.)

**12 · Solvers** — `solver_profiles` (cached projection over badges +
solution authorship + circle leadership, nightly) + opt-in
`solver_availability` sidecar.

**13 · Saathi** — `saathi_interest_signals`, `saathi_applications` (PII),
`saathi_assignments` (Mandate axis: scope_layer × role × term × custody),
`seva_hours_ledger`, `saathi_cohorts` [fwd], `saathi_cohort_members` [fwd],
`saathi_care_pods` [fwd], `saathi_care_checkins` [fwd], `saathi_sabbaticals`
[fwd], `governance_bodies` + `governance_body_members` (forum/council/
elders/youth-cohort), `youth_payouts` [fwd] (PII).

**14 · Help & feedback** — `help_articles`, `feature_requests`,
`feature_request_votes`, `feature_request_comments`, `accessibility_concerns`
[fwd].

**15 · Crisis** — `crisis_events`, `crisis_helplines` (evergreen).

**16 · Mediation / Care** — `mediation_cases` [fwd] (PII, editorial-only).

**17 · Monetization & memberships (non-custody)** — `membership_tiers`,
`wallets`, `transactions`, `subscriptions`, `entitlements`, `sponsorships`,
`donation_referrals`, `webhook_events`, `digest_issues` [fwd],
`patrons` [fwd], `patron_subscriptions` [fwd].

**18 · Commerce (EcoBazaar / Vastra)** [fwd] — `marketplace_listings`,
`marketplace_orders`, `vastra_skus`, `vastra_orders` (PII shipping),
`authentic_circular_badges`, `solution_template_royalties` (anti-MLM:
no downstream-recipient column), `grant_applications`, `grant_awards`,
`grant_reports`.

**19 · Media / Voice** [fwd] — `conversations`, `utterances`, `intents`
(voice intake); `editorial_inbox`, `editorial_drafts`,
`charter_classifier_blocks`, `slow_news_exceptions`, `social_publishes`;
`compass_corpus_items`, `compass_outputs`, `compass_audits`;
`charter_versions`.

**20 · Awards / SevaThons** [fwd] — `awards`, `awards_nominations`,
`awards_peer_reviews`, `awards_anomaly_findings`, `micro_grants`.

**21 · AI & observability** — `ai_suggestions` (wide `kind` enum + run/
conversation/intent uuid — no DB FK), `ai_interactions`, `embeddings`, `audit_log`
(partitioned), `editorial_inbox` (shared with 19).

**22 · Config & system** — `system_config`, `system_thresholds`,
`rate_limit_policies`, `rate_limit_counters`, `stage_slas`, `cta_overrides`,
`ai_cost_limits`, `seed_runs`, `no_ai_cadence_log` [fwd].

Rough count: ~120 tables (≈50 active/near-term, ≈70 forward). The forward
tables are modelled now and created additively when their feature ships; they
are what _buys the freeze_.

## 8. Deliverables & sequencing

Eight docs under `docs/db-v2/` (all registered in `docs/INDEX.md`):

1. `overview.md` — goals, principles, freeze contract.
2. `decisions.md` — locked + resolved-default log; rationale + freeze
   rationale each.
3. `erd.md` — mermaid ERD by cluster.
4. `tables.md` — full per-table catalog (columns, types, FKs, enums,
   indexes, RLS intent, PII flags, storage-key columns).
5. `migration-map.md` — old → new; merged / renamed / dropped (justified);
   backfill notes. _(needs the inventory agent's output)_
6. `rls-matrix.md` — per-table CRUD + the negative tests to write.
7. `storage-r2-map.md` — every storage column → bucket, visibility, key
   convention (handoff to R2 cutover).
8. `freeze-checklist.md` — walk the 12-month roadmap; prove each feature
   lands with no migration; go / no-go.

**Sequencing (honours "propose model + catalog first, then stop"):**

- **Phase A — model + catalog** → `overview` + `decisions` + `erd` +
  `tables`. **CHECKPOINT: pause for founder review.**
- **Phase B — validation docs** (after model approval) → `migration-map`
  - `rls-matrix` + `storage-r2-map` + `freeze-checklist`.
- **Phase C — SQL** (after blueprint approval) → Drizzle + migrations +
  RLS + negative tests, one reviewable chunk at a time. **Not in scope
  until both checkpoints pass.**

## 9. Process guardrails

- **No DB touching.** Don't run against Test or Live. Supabase MCP is bound
  to a different org — not used.
- **IST timestamps**, `DD MMM YYYY`.
- **Register every new doc** in `docs/INDEX.md` (correct section + nav).
- **RLS-first**: every table in the catalog declares an RLS intent + a
  planned negative test (detailed in `rls-matrix.md`).
- When SQL eventually lands (Phase C): pnpm only; deploy via git push; DB
  via GitHub Actions; one logical chunk per PR.

## 10. Decisions taken (21 May 2026; formerly "open questions")

1. **`posts` → `content`** — proceeding (mechanical under clean-slate; data
   moves per `migration-map.md`).
2. **Freeze scope = core-freeze (DECIDED).** Model all ~120 tables here;
   create existing + ~33 near-term now; create the ~40 isolated
   forward-domain tables additively when their feature ships. Not strict
   pre-create-all.
3. **Reactions: downvote stays dropped** (already removed in P2.0; CLAUDE.md
   "no disgust") — kinds `like/verify/save/share`.
4. **Anti-MLM** — `solution_template_royalties` has no downstream-recipient
   column; the omission is the hard constraint.
