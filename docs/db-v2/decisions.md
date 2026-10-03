# SevaPremi v2 database — decision log

> **Status:** DRAFT blueprint — awaiting founder approval. · **Date:** 21 May 2026
>
> Companion to [overview](overview.md), [erd](erd.md), [tables](tables.md).
> Each entry: **Decision → Rationale → Freeze rationale → How it lands.**
> `LOCKED` = founder pre-decided (do not re-open). `DEFAULT` = resolved here
> from [`pending-decisions.md`](../pending-decisions.md); reversible before
> SQL.

---

## Part A — Locked structural decisions

### A1 · Polymorphic content core `LOCKED`

**Decision.** One `content` table (rename of today's `posts`) with
`type ∈ {problem, idea, solution_template, story, inspiration, news}` and
typed sidecars (`problem_details`, `idea_details`, `solution_details`,
`story_details`, `inspiration_details`). Reactions, comments, media, tags,
i18n, moderation, flags, share, revisions, relations attach to `content`
once and work for every type.

**Rationale.** This is the model the live DB already proved
(`docs/expert-review-posts-architecture.md`). It gives one shareable URL
pattern, one OG/JSON-LD generator, one moderation surface, and type-safe
columns where they matter — without triplicating infra per type.

**Freeze rationale.** New content types (`news`, future `petition`/`pledge`)
are a new `type` value + a new sidecar table — additive, never an alter.
The cross-cutting tables never change when a type is added.

**How it lands.** `content` + `content_i18n` + 5 `*_details` sidecars
(cluster 4); polymorphic attachments in cluster 5. `news` is added to the
type set now so the media-house roadmap needs no enum edit.

### A2 · Two separate circle families `LOCKED`

**Decision.** `action_circles` (project-management / missions) and
`local_circles` (neighbourhood meetups / SevaMilan) are **separate table
families**, not one table with a `type` enum.

- `action_circles`: members, subprojects (8 kinds), milestones, tasks,
  obstacles, impact metrics, optional Solution-Template/problem anchor,
  ≤3 changeleaders. The heavyweight execution unit (today's "Mission
  Circle").
- `local_circles`: lightweight membership + ₹365 State Pass +
  `local_circle_meetups` (own RSVP path) + `meeting_places`.

**Rationale.** They share almost no columns or lifecycle. A `type` enum
would force nullable columns for half the rows and a branching RLS policy.
Two families keep each policy and each query simple.

**Freeze rationale.** Each family evolves independently; neither blocks the
other. The "Mission Action Circle" governance overlay (P-P-N-C caps) is a
_sidecar_ on `action_circles`, not a third family — so government features
land additively.

**How it lands.** Cluster 8 (action circles + governance sidecar) and
cluster 9 (local circles + meetups + meeting places). Standalone `events`
(cluster 10) link to _either_ family via `(linked_circle_type,
linked_circle_id)` — already the shape shipped in the `events` table.

### A3 · Unified taxonomy + polymorphic join is the _one_ filter mechanism `LOCKED`

**Decision.** A canonical `tags` registry (i18n labels, aliases, category,
lifecycle) + a polymorphic `entity_tags` join + a small set of typed
**facets**. No tag/category arrays scattered across tables.

**Rationale.** Today's three styles mean a filter built for problems does
not work for solutions or events. One registry + one join means every
listable entity is filterable the same way, and the synonym/alias logic
lives in exactly one place.

**Freeze rationale.** New filter dimensions are new `tags.category` values
or new rows — never a column on N tables. "Causes" (funder filter, follow
target) are modelled as `tags` with `category = 'cause'`, so a new cause
is a row.

**How it lands.** Cluster 6: `tags`, `tags_i18n`, `entity_tags`,
`categories` (the hierarchical sector facet, FK from content), `category_meta`
(sensitivity). Today's `posts.tags text[]` and the various
`applicable_categories text[]` collapse into `entity_tags`; `tag_registry`
becomes `tags`. The **facet set** is defined once (see A3-facets below).

**A3-facets — the facet model (defined once, applied everywhere).** Every
listable entity is filterable on: `category` (FK → `categories`, with
hierarchy roll-up), `locality` (FK → `localities`, with layer roll-up so a
City filter matches its wards via `path`), `lifecycle_state` (see C1),
`persona_relevance` (derived via the CTA registry, not stored per row),
`cause` (a `tags` row), `date` (`created_at` / entity date column), and
`distance` (PostGIS on `localities.center`). Indexes specified in
[tables](tables.md): GIN on `entity_tags` and FTS, btree on facet FKs,
GIST on geo, HNSW on vectors.

**A3-cardinality — one primary category, many sector tags `DEFAULT`.** A
listable entity carries a **single** `content.category_id` (its canonical
home — drives the URL/SEO breadcrumb, the stage SLA, the `category_meta`
sensitivity guardrail, and stakeholder routing) **plus** any number of
additional sectors/causes as `entity_tags` (`category='sector'|'cause'`).
Cross-cutting problems (sanitation + child-welfare + health) stay fully
discoverable through the tag join. **Why it survives a freeze:** the report
UX can move from a single-category picker to a multi-select with **no
migration** — extra picks just write more `entity_tags` rows while
`category_id` remains the deterministic primary. Sensitivity defaults to the
primary; "tightest of primary + any sensitive sector tag" is a policy tweak,
not a schema change.

### A4 · Authority badges are a closed enum `LOCKED`

**Decision.** `authority_credentials.kind` is a closed enum, domain-scoped
via `scope`. Frozen wide to include the P2 additions now:
`verified_doctor`, `verified_lawyer`, `verified_engineer`,
`verified_teacher`, `verified_journalist`, `public_figure`, `media_outlet`,
`local_authority`, `ngo_official`, `gov_official`, `verified_mediator`,
`verified_chartered_accountant`, `verified_ecologist`, `verified_saathi`,
`verified_agriculturist`, `verified_social_worker` (the last two added
**22 May 2026 per founder ruling** — rural pilots (Patdi) surface agriculture;
social work was absent; R5). **16 values.**

**Rationale.** A closed set prevents credential-kind sprawl and keeps the
endorsement-weight `domain_match` logic legible. `scope` (text, e.g.
`cardiology`, `municipal-law`, a category slug) carries the domain nuance
without exploding the enum.

**Freeze rationale.** The enum is frozen wide so the 12-month badge roadmap
(mediation, CA, ecology, Saathi verification) needs no CHECK edit. Anything
genuinely new beyond these is a `pending-decisions.md` revisit, not a
sprint task.

**How it lands.** `authority_credentials` (cluster 2) with `source_track_id`
(nullable **uuid, app-validated, no DB FK** — `SwaVikas_tracks` is a
forward/on-ship table, so a real FK would force a banned later
`ALTER ADD CONSTRAINT`; R1 fix 22 May 2026, mirrors `ai_suggestions.intent_id`)
for SwaVikas-granted credentials, and `expires_at` for the 3-year
Solution-Steward expiry.

### A5 · Preferences are normalized tables `LOCKED`

**Decision.** `user_preferences` (notifications, locale, theme, privacy as
typed columns + a sparing `extras jsonb`), `user_follows` (polymorphic:
localities / tags / circles / profiles / causes / planning_regions),
`user_interests` (computed signals, nightly), `digest_subscriptions`
(reuse the `locality_digest_subscribers` Razorpay pattern, auto-renewing).

**Rationale.** A single `profiles.settings jsonb` blob can't be queried,
RLS'd, or indexed. Typed columns keep notification routing and privacy
enforcement honest; `user_follows` powers the Matching Engine; the jsonb
escape hatch is allowed _only_ on `user_preferences` for genuinely
free-form UI prefs.

**Freeze rationale.** New preference = a typed column added _only if
queried_, else a key in `extras`. New follow target = a new
`entity_type` value (frozen wide). No migration for either.

**How it lands.** Cluster 1. `user_interests` already exists; the rest are
formalised. `digest_subscriptions` generalises today's
`locality_digest_subscribers`.

### A6 · CTA engine is hybrid `LOCKED`

**Decision.** Type-safe code defaults remain the source of truth
(`apps/web/lib/cta/registry.ts`, snapshot-tested) **plus** an optional
`cta_overrides` table for per-locality / experiment tweaks editorial can
make without a deploy.

**Rationale.** Code config is versioned, type-safe, and fast; the DB
override table buys runtime flexibility for pilots without giving up the
compile-time guarantees the CTA Engine relies on.

**Freeze rationale.** New CTAs ship in code (a deploy, not a migration);
per-locality experiments are _rows_ in `cta_overrides`. The table shape
(scope, entity_type, persona, cta_json) is generic, so no schema change
per experiment.

**How it lands.** `cta_overrides` (cluster 22). The engine reads code
defaults, then layers any matching override rows.

### A7 · pgvector embeddings now `LOCKED`

**Decision.** Enable `pgvector` and ship a polymorphic `embeddings` table
(subjects: `content`, `tags`, `profiles`, `action_circle`) for semantic search,
duplicate detection, "Suggested for You," and "similar missions." Search backend
= Postgres FTS + pgvector; no external search engine. (`action_circle` pre-added
22 May 2026 — R5.)

**Rationale.** Already the `pending-decisions.md` default and the
architecture's stated plan (E5-base 768d on Railway). Keeping vectors
in-DB keeps the security surface unified and avoids a second datastore.

**Freeze rationale.** `model` + `dim` columns make an embedding-model swap
a background re-embed + read-path flag flip — never a migration. New
subject types are a frozen-wide `subject_type` enum.

**How it lands.** `embeddings(subject_type, subject_id, model, dim,
vector, content_hash, unique(subject_type, subject_id, model))` with an
**HNSW** index from day 1 + per-`subject_type` partial indexes (cluster 21).
**Dimension is frozen at 768**: a same-dim model swap is a background re-embed

- read-path flag flip (no migration); a different dimension is an additive
  `embeddings_<dim>` table, never an ALTER. Generation goes through
  `ai_suggestions`/the embedding service; never a direct agent write.

### A8 · Storage is provider-agnostic `LOCKED`

**Decision.** Store `(bucket, object_key, visibility)` — never a full
Supabase URL. URLs are constructed at read time by a storage adapter.

**Rationale.** Today's tables store `*_path` / `*_url` strings tied to
Supabase Storage. Abstracting to the triple decouples the DB from the
provider.

**Freeze rationale.** The later R2 cutover becomes a config + adapter
change with a key-prefix backfill — no schema migration. Every
storage-bearing column is enumerated in [storage-r2-map](storage-r2-map.md).

**How it lands.** Every media/document column in v2 is a triple. Buckets
carry forward (`public-media`, `user-uploads`, `documents`,
`private-evidence`, `ai-artifacts`) with `visibility ∈ {public, private,
pii}` recorded per column.

---

## Part B — Resolved open decisions (Step 6)

### B1 · Mission vs Action Circle vs Subproject hierarchy `DEFAULT`

> **Revised by E5 (22 May 2026):** Mission is now a **first-class strategic
> parent** (`missions`, National/State/District), and "Action Circle" is the sole
> name for the execution unit. The text below stands except that the parent is no
> longer "occasional" — see Part E5.

**Decision.** The **Action Circle is the mission unit.** Subprojects
(closed enum: research / funding / events / promotion / outreach /
advocacy / monitoring / other) hang under it. "Mission Action Circle"
(District+ scope, P-P-N-C governance) is a **sidecar + flags** on
`action_circles`, not a separate entity. A lightweight `campaigns` parent
exists (forward) _only_ for when multiple circles must roll up.

**Why it survives a freeze.** Government/P-P-N-C features are a sidecar
table + columns that exist now; multi-circle rollup is the `campaigns`
table (forward/on-ship). `action_circles.campaign_id` is a **no-FK uuid**
populated when a campaign is created, so creating `campaigns` later alters
nothing (R1 fix 22 May 2026). Neither alters `action_circles`.

### B2 · "Seva Milan" branding `DEFAULT`

**Decision.** Seva Milan is the **umbrella brand for in-person
gatherings**. One-offs = `events`; recurring circle sessions =
`local_circle_meetups`. Both surface under one UI; the data stays in two
purpose-shaped tables.

**Why it survives a freeze.** The UI brand is presentation; the two tables
already cover one-off and recurring shapes. No schema change if the brand
name evolves.

### B3 · Trust-score & endorsement-weight formulas `DEFAULT`

**Decision.** Ship the `pending-decisions.md` defaults behind a
`formula_version` column.

- Trust: `score = 0.4·badge_weight + 0.3·endorsement_received_weight +
0.2·mission_success_rate + 0.1·validation_accuracy`, clamped [0,100].
- Endorsement weight: `weight = base[kind] × badge_multiplier ×
domain_match`; `base = {validate:5, verify_local:2, amplify:3,
fund_committed:4}`; `badge_multiplier ∈ [1.0, 3.0]`; `domain_match ∈
{0.0, 0.5, 1.0}`.

**Why it survives a freeze.** Re-tuning bumps `formula_version` and
recomputes — the stored numbers change, the schema does not. Editorial
overrides are an auditable column, not a new table.

### B4 · Stage SLAs `DEFAULT`

**Decision.** Create `stage_slas(problem_type, stage, sla_days)` now;
leave values null until configured. `stalled` is computed (now −
`stage_entered_at` vs SLA).

**Why it survives a freeze.** Turning SLAs on is inserting rows, not a
migration. Per-locality SLAs later are more rows (the scope columns exist).

### B5 · Comment depth, personas, Bhashini `DEFAULT`

- **Comments** = flat + one reply level (`parent_comment_id` nullable, a
  trigger forbids a reply-to-a-reply). Polymorphic `comments` table.
- **Personas** = multi-select; stored on `profiles.personas[]`.
- **Bhashini** = hybrid: pre-translate editorial content at publish;
  on-demand-cached for UGC, written to `*_i18n` with `source='machine'`.

**Why it survives a freeze.** All three are already the committed CLAUDE.md
defaults; v2 simply formalises the tables (`comments`, `*_i18n`) that
implement them.

### B6 · Verifier sourcing `DEFAULT (decided)`

**Decision.** AI screens new Solution Templates / Inspirations for
spam/safety → any **verified domain Expert** in the relevant `scope` _or_
**editorial** signs off. Tracked via `solution_details.verified_by` +
`is_verifier_for_category()`.

**Why it survives a freeze.** Verifier eligibility is a function over
`authority_credentials` + `platform_roles`, both of which exist now.

---

## Part C — Cross-cutting policy decisions

### C1 · One lifecycle vocabulary `DEFAULT`

**Decision.** Replace the ~8 divergent enums with **one** generic
`lifecycle_state` vocabulary used as the _moderation/visibility_ axis on
every content-bearing entity, plus small **typed sub-state** enums where a
domain genuinely needs workflow nuance.

- Generic moderation axis (`content.moderation_state`):
  `visible | under_review | hidden | removed` (superset; `feature_request`
  comments use the same set).
- Generic publication axis (`content.visibility`):
  `public | unlisted | private`.
- Generic terminal-aware **workflow** sub-state, named uniformly:
  `draft | in_review | active | resolved | rejected | archived` — with
  per-type CHECK subsets. "Verified" maps to `active` for
  solutions/inspirations; "retired" maps to `archived`; "rejected" is the
  failed-review terminal. One word per concept, everywhere.

**Why it survives a freeze.** The vocabulary is frozen wide; a domain that
needs a new step uses a typed sub-state enum _for that domain only_,
declared wide now (e.g. `solution_details.workflow_state`,
`action_circles.status`). No shared enum is edited.

### C2 · Tagging unification `DEFAULT`

**Decision.** `tag_registry → tags` (+ `tags_i18n` extracted from the
`display_label_i18n jsonb`). All `*.tags text[]` and
`*.applicable_categories text[]` become `entity_tags` rows. `categories`
becomes a real hierarchical table; `problem_details.category` becomes
`content.category_id` FK (closing today's no-FK gap). `category_meta`
keeps the sensitivity flag, now FK'd to `categories`.

**Why it survives a freeze.** New tags/categories are rows; the synonym
engine has one home. See [migration-map](migration-map.md) for the array→join
backfill.

### C3 · Naming `LOCKED/DEFAULT`

- `posts → content` (`LOCKED` by A1). Migration moves data; routes
  `/{problems|solutions|stories|ideas|inspirations}/[slug]` keep their
  type-prefixed shape (slug stays globally unique on `content`).
- "Mission Circle" → `action_circles` (`DEFAULT`). Conceptual rename only;
  no data exists yet.
- `localities.type → localities.layer` with the 9-value Location-Layers
  enum (ADR 001/004) — v2 lands this rename that the live DB still owes.

### C4 · Reactions: no downvote `DEFAULT (already shipped)`

**Decision.** `reactions.kind ∈ {like, verify, save, share}`. No downvote /
disgust (CLAUDE.md). The live DB already dropped `up_count`/`down_count`
and overhauled `post_reactions.kind` to this set in P2.0 — v2 continues it
and generalises `post_reactions → reactions` (polymorphic). The separate
`post_verifications` (evidence-bearing) folds into `endorsements` as
`kind='verify_local'`.

**Why it survives a freeze.** Civil-disagreement is out of scope by
policy; concerns route privately to `flags`. No schema pressure to add a
downvote.

### C5 · Anti-MLM constraint `DEFAULT`

**Decision.** `solution_template_royalties(template_id, recipient_user_id,
share_pct, role_kind)` has **no downstream-recipient column** — royalties
attach to a template and its direct authors/role-holders, never to a
referral chain. The absence is the safeguard.

**Why it survives a freeze.** A referral-chain feature would require a new
column/table — which the freeze forbids and policy rejects. The schema
makes the anti-pattern impossible by omission.

### C6 · Polymorphism & generic-registry policy `LOCKED`

See [overview §4.2](overview.md). Summarised: typed content core →
single-parent attachments → closed-enum cross-entity attachments → `kind`
-discriminated uniform registries. This is _the_ mechanism that keeps ~100
roadmap features on ~120 tables instead of ~250. The cross-entity `entity_type`
enum is **frozen wide** (R2 fix 22 May 2026) to include the forward attachable
entities (`organization`, `sevashop_listing`, `SwaVikas_track`/`_module`,
`yatra`, `webinar`, `kendra`, `compass_corpus_item`, `micro_grant`), so a new
attachment target is **data, not a CHECK edit** — see
[tables Conventions](tables.md).

### C7 · PII has no back doors `DEFAULT`

**Decision.** PII (hard rule 10) is controlled at the _column_ level, but it
must not leak through non-column shapes. No raw PII in generic `jsonb`/text
payloads (`ai_suggestions.payload_jsonb`, `webhook_events.payload`,
`notifications.payload`), free text (`comments.body_md`), transcripts/ASR
(`media.transcript`, `utterances.raw_text`/`transcript_text`), or embedding
source text — unless that surface is classified with an explicit retention +
redaction policy. **Precise geo** (`endorsements.geo_lat/lng` for
`verify_local`, any `precise_geo`) is coarsened/jittered for public display or
kept private and consent-gated; only coarse geo is public by default.

**Why it survives a freeze.** This is a _policy + lint + RLS_ concern, not a
schema one — enforced by the redaction lint, `_safe` views, and a
classification check on jsonb-bearing columns. New surfaces inherit it with
no migration.

**How it lands.** A `pii_class` note per jsonb/text/transcript column in
[tables](tables.md); precise-geo columns default to a private or
`_safe`-coarsened read path; the redaction lint covers payload columns. PII
negative tests in [rls-matrix](rls-matrix.md).

---

## Decisions resolved at the Phase-A checkpoint (21 May 2026)

1. **Freeze scope = core-freeze (DECIDED 21 May 2026).** Create the existing
   - near-term tables now; create the isolated forward-domain tables
     additively when their feature ships — an additive new table with no FK
     from an existing table does not break the freeze. The "create now" vs
     "on-ship" split is recorded in [migration-map](migration-map.md) Part 3.
     (This supersedes any "strict pre-create all" reading; the docs use
     core-freeze throughout.)
2. **`posts → content` rename — proceeding** (default; mechanical under
   clean-slate, touches every FK + route). Flag if you want `posts` kept.
3. **Anti-MLM omission (C5) — proceeding** as the hard constraint
   (`solution_template_royalties` has no downstream-recipient column).

---

## Part D — v2.1 pivot (21 May 2026)

Terminology rebrand + new subsystems, per
[`db-v2.1-pivot-delta`](../../.claude/plans/db-v2.1-pivot-delta.md). The four
forks below are **locked**; deep per-table RLS/flows land per-feature.

### D-brand · Seva\* terminology map `LOCKED`

| Concept                             | Brand          | DB table(s)                                      |
| ----------------------------------- | -------------- | ------------------------------------------------ |
| Every member                        | **SevaPremi**  | `profiles`                                       |
| Elevated contributor (was "Solver") | **SevaLeader** | `sevaleader_profiles`, `sevaleader_availability` |
| Granted field role                  | **SevaSaathi** | `saathi_*` (terse)                               |
| Hub @ area-cluster/district/state   | **SevaKendra** | `kendras` (+ `layer`)                            |
| Marketplace / EcoBazaar             | **SevaShop**   | `sevashop_listings`, `sevashop_orders`           |
| Academy / learning                  | **SwaVikas**   | `SwaVikas_*`                                     |
| In-person gatherings                | **SevaMilan**  | `events`, `local_circle_meetups`                 |
| Travel-together journeys            | **SevaYatra**  | `yatras`, `yatra_participants`                   |
| ~~Vastra apparel~~                  | **dropped**    | `vastra_*` removed                               |

**D2 (naming):** terse table names + Seva\* as the brand/display layer
(`saathi_*`/`kendras` kept terse; only solver/marketplace/academy renamed,
vastra dropped). **D3:** SevaLeader = the renamed Solver projection; the
Changeleader persona is unchanged.

### D-wallet · Points-only wallet `LOCKED` (D1)

**Decision.** SevaPremi has **no PPI licence**, so **no wallet holds real user
money.** `wallets` is a **non-monetary, non-cashable Seva-points** balance
(`points_balance`) + append-only `points_ledger`. Money stays as the frozen
model: SevaPremi's own membership revenue in `transactions`/`subscriptions`;
contributions recorded non-custodially in `donation_referrals`. **Freeze
rationale:** earn/spend rates are `system_config` (data); a real-money wallet
is parked in `pending-decisions.md` pending a PPI licence/partner — its absence
is the safeguard.

### D-rewards · Single-level only `LOCKED` (D4, extends C5)

Affiliates, promo codes, webinar host/speaker rewards, and revenue-share are
**single-level**: a party earns on **their direct** referral / attendee-signup
/ sale only. `affiliate_referrals`, `promo_code_redemptions`, and
`revenue_share_agreements` carry **no downstream-recipient column** — the
schema makes MLM impossible (per C5). Reward rules live in tunable
`reward_jsonb` / `system_config`, not schema.

### D-commit · Seva commitment (time + money) `DEFAULT`

A SevaPremi may pledge **~25h/month** + **~5% of monthly expenses**
(`seva_commitments`). Actuals roll up from `seva_hours_ledger` (hours, now
all SevaPremi) + `transactions`/`donation_referrals` (money). Targets are
data, not schema.

### D-claim · Claiming scraped/seeded data `DEFAULT`

Public-source data seeds **placeholder** rows (`is_placeholder=true`) on
`profiles`/`stakeholders`/`sevaleader_profiles` (organizations merged into
stakeholders per E1). A real user
**claims** one via `claims` (evidence → editorial approval) which sets
`claimed_by`/`claimed_at` and transfers edit rights. **DPDP** lawful-basis +
verification path: see [consent-and-dpdp](consent-and-dpdp.md).

---

## Part E — Actor & structure model (decided 22 May 2026)

> Founder-decided in session, refining the **draft** before freeze. These revise
> draft tables/decisions only (no locked A1–A8 is overridden). Theme: "everyone is
> a solver" — unify at the role/view layer, keep typed identity tables.

### E1 · Merge `organizations` into `stakeholders` `DEFAULT`

**Decision.** Fold the draft `organizations` table into `stakeholders` (the
general, already-shipped directory of every non-person actor:
`govt_body | ngo | rwa | individual | media | corporate | school | family | office | other`).
Add `is_account bool` (false = passive directory entry, possibly scraped/unclaimed;
true = a live account with members acting on its behalf) + the account columns
organizations carried (`flags jsonb` 80G/12A/FCRA/CSR, `onboarding_status`;
website/logo/verified already exist). `org_members → stakeholder_members`. The
self-link `stakeholders.org_id` is removed; every `*_org_id`/`ngo_id` FK repoints
to `stakeholders`.

**Why.** Kills the duplication (same NGO as both an `organizations` and a
`stakeholders` row) flagged in freeze-review §9. `organizations` was an unshipped
draft table → doc-only; the cutover rebuilds `stakeholders` with the extra
columns. **Removes a table + a pile of FKs.** Touches no locked decision.

### E2 · "Solver" is a role/view, not a merged identity table `DEFAULT`

**Decision.** Keep **two identity tables** — `profiles` (people) + `stakeholders`
(every entity); different PII/RLS/columns (same logic as A2). "Solver" = (a) a
**union view** over `sevaleader_profiles` (people) + `stakeholders` (entities) for
the `/solvers` directory; (b) a polymorphic **`actor ∈ {profile, stakeholder}`**
for participation/endorsement (E1 shrinks the set to those two). Split the layers:
**involvement/credit = polymorphic actor; membership/permission = people** (orgs
can't authenticate — a human always acts).

### E3 · `content_stakeholders → entity_stakeholders` (Q3) `DEFAULT`

**Decision.** Polymorphic over `entity_type ∈ {content, action_circle}`:
`(entity_type, entity_id, stakeholder_id, relation)`,
`relation ∈ {responsible | contributor | affected | supporter | funder}`. One
mechanism links institutions/offices to **both Problems and Action Circles** (today
a mission reaches stakeholders only transitively via its problems).

### E4 · First-class, rotation-aware positions — `office_holders` `DEFAULT`

**Decision.** An **office** is a `stakeholders` row (`kind='office'`). A **tenure**
is the new `office_holders` table: `office_id → stakeholders`,
`holder_profile_id → profiles (nullable)`, `role_title`, `term daterange`,
`status active|ended|vacant|interim`, `source elected|appointed|hereditary|administrative`,
`endorsed_by`, `evidence`. **Rotation is factored**: append-only (a handover closes
the term + inserts a new row, never overwrites → succession history); a trigger
enforces ≤1 `active` tenure per office (interim allowed); "who held it on date D" =
`term @> D` (GIST index); the holder's `authority_credentials.expires_at` aligns
with the term so trust-weight lapses on exit. Generalises the proven
`saathi_assignments` pattern (kept separate). Forward/on-ship; FKs only to existing
tables → additive.

### E5 · `campaigns → missions` — first-class strategic parent `DEFAULT (revises B1)`

**Decision.** Promote the draft `campaigns` rollup to a first-class **`missions`**
table: a strategic programme at **National / State / District** scope
(`scope_layer`), with `action_circles.mission_id` **nullable** (an Action Circle
may stand alone or belong to a Mission). The **P-P-N-C governance overlay attaches
to the Mission**, not to each circle. Hierarchy: **Mission (strategic) → Action
Circle (local execution, ≤3 SevaLeaders) → Subprojects → Milestones → Tasks**, with
the Solution Template anchor optional.

**Revises B1** ("the Action Circle _is_ the mission unit"): Mission becomes the
first-class parent; **"Action Circle" is the sole name for the execution unit** —
**"Mission Circle" / "Mission Action Circle" labels are retired** (terminology
cascade in CLAUDE.md north-star + architecture-three-layer + journeys — doc edits,
not schema). **A2 untouched** — a Mission is a programme above circles, not a third
circle family. `mission_id` stays a no-FK uuid (R1 discipline); `campaigns` was
forward, so rename + `scope_layer` are pre-freeze.

### E6 · Progressive PM + funder canonicalization (Q4) `DEFAULT`

- **`tasks.circle_id` (required)**, `subproject_id`/`milestone_id` optional —
  mirrors `milestones`. Enables a flat checklist (`circle → tasks`) for simple
  circles and the full `circle → subproject → milestone → task` for complex ones;
  PM structure is opt-in/progressive.
- **Funder canonicalised**: drop the redundant `action_circle_members.role='funder'`
  (now `leader | coordinator | contributor | volunteer`). A funder = a
  `fund_committed` **endorsement** (pledge) + a `donation_referrals` row (recorded,
  non-custodial money), and `entity_stakeholders.relation='funder'` for
  institutional funders.
