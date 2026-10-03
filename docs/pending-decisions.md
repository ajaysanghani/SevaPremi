# Pending Decisions

Open architectural decisions for SevaPremi. Each entry has a
**Default** (so the codebase keeps moving), a **Trigger to revisit**
(so it does not rot silently), and **Options** considered. When a
decision is made, move the entry to `docs/adr/NNN-<title>.md` with
the rationale.

> Last reviewed: 2026-04-25.

---

## Search backend

**Default**: Postgres FTS + pgvector for semantic search. Keep it
in-database.

**Trigger to revisit**: result-quality complaints OR > 10k problems
indexed OR query latency > 200 ms p95.

**Options**:

- Postgres FTS + pgvector (default — free, in-DB)
- Typesense (self-host, fast, simple)
- Meilisearch (self-host or managed, ergonomic)
- Algolia (managed, fast, expensive)

---

## Bhashini trigger model

**Default**: pre-translate at publish for editorial content;
on-demand for user-generated content.

**Trigger to revisit**: translation cost > ₹10k / month OR latency
complaints OR Bhashini SLA degradation.

**Options**:

- Pre-translate at publish (predictable cost; storage hit)
- On-demand per view with cache (cheaper for long-tail; cold-cache
  latency)
- Hybrid (default)

---

## Razorpay webhook idempotency

**Default**: deferred. When implementing, use Razorpay's `event_id`
as the idempotency key.

**Trigger to revisit**: when payments domain enters a phase plan.

**Options**:

- Razorpay `event_id` as primary key on a `webhook_events` table
- Composite key from `(payment_id, event_type)`
- Redis SETNX for fast dedup + DB log

---

## Realtime updates

**Default**: poll + `revalidateTag` every 30–60 s. No Supabase
Realtime WebSockets yet.

**Trigger to revisit**: a feature genuinely needs sub-second
freshness (live event coverage, auctions) OR users complain about
staleness on high-engagement pages.

**Options**:

- Polling (default — cheap, robust on India 4G)
- Supabase Realtime (live — expensive at scale, churn on 4G)
- Server-Sent Events (one-way live, lighter than WS)

---

## Stage SLAs (north-star flow)

**Default**: null. `stalled` is computed only once SLAs are set
per `problem_type`.

**Trigger to revisit**: 100+ active problems and editorial wants a
"stuck" dashboard.

**Options**:

- Single global SLA per stage (simple, blunt)
- Per-`problem_type` SLA (default — useful)
- Per-locality + per-`problem_type` (overkill until pilots prove it)

---

## Map tile provider

**Default**: maplibre-gl with the cheapest credible tile provider
at launch (likely MapTiler free tier or Stadia Maps).

**Trigger to revisit**: tile costs > ₹5k / month OR provider
rate-limits hit OR India-specific tile-quality complaints.

**Options**:

- MapTiler (cheap, India coverage acceptable)
- Stadia Maps (good styles, fair pricing)
- Mapbox (good, expensive)
- Self-host tiles (cheapest at scale, ops cost)

---

## Map experience upgrade

**Default**: maplibre-gl with default styling + clustered markers.

**Trigger to revisit**: pilot feedback shows users want richer
interactions (heatmaps, geofence draw, route planning).

---

## Comments threading depth

**Default**: flat with 1-level reply (committed in CLAUDE.md).

**Trigger to revisit**: usage shows people want deeper threads
(rare on civic platforms — most engagement is flat).

---

## Feature-flag provider

**Default**: PostHog feature flags (committed in CLAUDE.md).

**Trigger to revisit**: PostHog flag latency hurts UX OR we need
server-side flag-evaluation patterns PostHog cannot serve.

**Options**: GrowthBook (self-host), Unleash (self-host), homemade
table.

---

## Trust-score formula

**Default**: deferred. Compute nightly into `user_trust_metrics.score`.
Initial formula proposed:
`score = 0.4·badge_weight + 0.3·endorsement_received_weight
       + 0.2·mission_success_rate + 0.1·validation_accuracy`,
clamped to [0, 100], with badge weights from a static table.

**Trigger to revisit**: 1k+ active users OR a dispute over score
fairness OR an investor due-diligence question on weighting.

**Options**:

- Static formula with static badge weights (default — simple,
  explainable)
- ML model trained on outcome data (premature; needs corpus)
- Editorial-overrideable score with per-user notes (good middle
  ground; defer until needed)

---

## Authority-badge taxonomy expansion

**Default**: 10 badges (`verified_doctor`, `verified_lawyer`,
`verified_engineer`, `verified_teacher`, `verified_journalist`,
`public_figure`, `media_outlet`, `local_authority`, `ngo_official`,
`gov_official`).

**Updated 22 May 2026** (v2 freeze A4): frozen wide to **16** — adds
`verified_mediator`, `verified_chartered_accountant`, `verified_ecologist`,
`verified_saathi`, `verified_agriculturist`, `verified_social_worker`. See
[db-v2/decisions A4](db-v2/decisions.md).

**Trigger to revisit**: editorial reports >5 valid credentials per
month that don't fit a kind OR a new domain (eg. environmental
science, agriculture, social work) becomes prominent in pilot data.

**Options**:

- Closed enum (default — simple, prevents bloat)
- Open `kind text` with a soft-allowlist (flexible, risks chaos)
- Hierarchical (e.g. `verified_doctor.cardiologist`) — defer

---

## Endorsement weight formula

**Default**: deferred. Initial proposal:
`weight = base[kind] × badge_multiplier × domain_match`,
where:

- `base[validate] = 5, base[verify_local] = 2, base[amplify] = 3,
base[fund_committed] = 4`
- `badge_multiplier` ranges 1.0–3.0 based on highest applicable badge
- `domain_match` ∈ {0.0, 0.5, 1.0} based on badge domain vs entity
  category

**Trigger to revisit**: ranking complaints OR gaming attempts
detected OR investor question on objectivity.

**Options**:

- Static formula (default)
- Editorial-overridable with audit (recommended once formula matures)
- Bayesian update from outcomes (premature)

---

## CTA Engine — config table vs code

**Default**: typed config in `apps/web/lib/cta/registry.ts` (code,
not DB). Snapshot tested.

**Trigger to revisit**: CTAs need editorial / non-engineer changes
without a deploy OR per-locality CTA experimentation OR per-tenant
overrides.

**Options**:

- Code config (default — versioned, type-safe, fast)
- DB-backed `cta_definitions` table (editable runtime, no deploy)
- Hybrid: code defaults + DB overrides (best long-term, more complex)

---

## Persona model — multi-select vs primary + secondary

**Default**: multi-select (committed in CLAUDE.md). All active
personas drive CTAs simultaneously.

**Trigger to revisit**: feed becomes too noisy for users with 3+
personas OR notification fatigue.

**Options**:

- Multi-select equal weight (default)
- Primary + secondary (one primary persona dominates feed; others
  unlock CTAs)
- Per-context persona switcher (overkill)

---

## Help docs platform

**Default**: MDX-in-app at `/[locale]/help`, backed by
`help_articles` table for editable content + static MDX for long-form
walkthroughs.

**Trigger to revisit**: editorial wants WYSIWYG OR docs hit > 500
articles OR multilingual editorial workflow needs more than the
`*_i18n` pattern provides.

**Options**:

- MDX-in-app + DB-backed articles (default — single domain, single
  auth, full SEO control)
- Mintlify (managed, polished, separate domain)
- Nextra (open-source docs site, separate domain)

---

## HelpAnchor enforcement (hard rule #12) — pilot deferral

**Decided 31 May 2026 — deferred.** `<HelpAnchor>`
(`packages/ui/help-anchor.tsx`) stays **disabled for the pilot**, and the CI
help-article-coverage check stays a **warning, not a blocker**. Novel platform
terms render as plain text. This formally relaxes **CLAUDE.md hard rule #12**
for the pilot window, mirroring the i18n postponement
([i18n-postponed.md](i18n-postponed.md)).

**Default**: anchor disabled, CI warn-only.

**Trigger to revisit**: post-pilot OR 1k MAU OR first user-confusion signal on a
novel term OR before any public marketing / press push (whichever comes first).

**Options**:

- Re-enable anchor + seed `help_articles` for all shipped novel terms + flip CI
  to **block** (the rule as originally written)
- Keep disabled, CI warn-only (default — lean for pilot)
- Passive tooltip/link without articles (middle ground; partial UX, no CI gate)

When re-enabled, move this to `docs/adr/NNN-helpanchor-pilot.md`.

---

## Feature-request voting model

**Default**: one vote per user, no negative votes, comments allowed,
public sort by vote count + recency.

**Trigger to revisit**: gaming detected (sock-puppet voting) OR
editorial wants weighted votes by persona / locality.

**Options**:

- One-user-one-vote (default — simple, fair)
- Weighted votes by trust score (rewards high-trust users; risks
  silencing newcomers)
- Locality-weighted (one Bir vote = N Mumbai votes; for hyperlocal
  features only)

---

## Verifier sourcing — who reviews Solution Blueprints and Inspirations

**Decided**: AI screens for spam / safety → any verified Expert in
the relevant domain OR editorial signs off (option C from prior
discussion). Move to ADR once implementation lands.

---

## Subproject taxonomy

**Default**: closed enum — `research | funding | events | promotion |
outreach | advocacy | monitoring | legal_action | procurement | other`.
**Updated 22 May 2026** (v2 freeze, R5): `legal_action` + `procurement`
pre-added — a frozen enum can't gain values later, and this entry already
named both as likely. See [db-v2/tables `subprojects`](db-v2/tables.md).

**Trigger to revisit**: pilots report >5 valid subprojects per month
falling into `other` OR a category emerges that significantly
reshapes mission planning beyond the pre-widened set.

**Options**:

- Closed enum (default — simple, prevents bloat)
- Open + soft-allowlist with editorial curation
- Tag-based (no enum, free-form tags)

---

## Profile "problems you want gone" — category↔location linkage

**Default**: capture a member's pain points as two **independent**
interest lists on the profile builder's reframed step ("Problems you
want gone") — `user_follows` rows of `entity_type='category'` (problem
categories) plus `entity_type='locality'` (areas they want fixed). No
new table; both already flow through the `profile_interests` view and
feed matching. Shipped 2026-06-28.

**Trigger to revisit**: matching needs the exact pair ("garbage _in_
Koramangala", not "garbage" AND "Koramangala" separately) OR members
ask to scope a specific problem to a specific area. That requires a
`profile_pain_points (profile_id, category_id, locality_id)` table —
**a schema change inside the v2 freeze, so it needs an ADR first.**

**Options**:

- Two independent follow lists (default — zero schema, ships now)
- `profile_pain_points` join table (exact pairing; needs ADR + RLS +
  negative tests, blocked by the v2 freeze)
- Free-text pain statements screened into `ai_suggestions` (heaviest;
  defeats the "make profile filling easier" goal)

---

## Failure-story auto-prompt cadence

**Default**: 90 days stalled in any single stage triggers an
auto-prompt to the Changeleader to capture an interim Failure /
Stuck Story. Manual capture allowed any time.

**Trigger to revisit**: feedback that 90 days is too long (mission
already abandoned) or too short (still gathering steam).

**Options**:

- 90-day fixed (default)
- Per-stage SLA-based (when stage SLAs are set; see "Stage SLAs")
- AI-detected stagnation (silence on updates + sentiment shift)

---

## Portfolio media/attachments

**Default**: `portfolio_items` (ADR 020) ships text-only — title,
description, link, date. No image/file evidence column.

**Trigger to revisit**: members asking to attach photos/certificates to
portfolio items, or the profile UX feeling flat against link-only entries.

**Options**:

- Storage-backed `media_path` column on `portfolio_items` (small additive
  widen + follow-up mini-ADR; needs bucket choice, upload UI, moderation
  queue, `next/image` domain allow-listing)
- Reuse an existing public bucket per docs/foundations/media-storage.md
- Stay link-only (a portfolio link can already point at media)
