# SevaPremi — Posts Architecture for Expert Review

**Author:** Ajay (founder)
**Date:** 2026-04-24
**Status:** Reviewed by external expert 2026-04-24 — green-lit to proceed.
Three feedback items folded into P1 (problem lifecycle expansion, merge
transparency UI, editorial-adoption safeguards). Three deferred with
explicit phase assignment (Ask layer → P2, Impact updates → P3,
reputation v2 → P3). Stakeholder role vocabulary updated to expert's
recommendation (responsible / contributor / affected / supporter).
**Context for reviewer:** SevaPremi is a hyperlocal civic problem-solving
platform for India. Stack: Next.js 15 App Router, Supabase (Postgres + Auth +
Storage + RLS), Drizzle, Razorpay, Bhashini, Claude. Phase 0 (auth + profiles)
shipped 2026-04-23. This note covers the foundational content model (P1).

---

## What we are deciding

How problems, solutions, ideas, and stories are stored, shared, moderated, and
discovered. This is a one-shot architectural decision — we want to lock the
shape now and add features on top, not restructure later.

## The core decision: unified `posts` shell with typed sidecars

Three options were considered:

- **(A) Pure unified `posts` table** with type-specific fields in JSONB.
  Rejected: loses type safety, RLS gets polymorphic, indexes suffer.
- **(B) Separate `problems`, `solutions`, `stories` tables.**
  Rejected: triplicates media, i18n, tags, reactions, comments, share infra.
- **(C) Shared `posts` shell + typed sidecars per type.** ← **Chosen.**

**Shape:**

```
posts                 -- the shareable atom (id, type, slug, author, locality,
                        source_lang, visibility, moderation_status, counters)
post_i18n             -- per-locale title + body, tsvector for search
post_media            -- images/video/audio (one infra for all types)
post_reactions        -- up/down/save/like in one table
post_share_events     -- append-only, drives share_count via trigger
post_flags            -- user reports
post_moderation_actions -- audit log, append-only
moderator_roles       -- scoped permissions (locality / language / category)
post_features         -- time-boxed pinning by scope
post_revisions        -- edit history (audit + moderation evidence)
share_attributions    -- 10-day referral chain from share → signup
user_interests        -- aggregated personalization profile (no event log)
rate_limit_policies   -- runtime-editable tier × action limits
rate_limit_counters   -- IP-bucketed counters for anonymous actions
seed_runs             -- idempotency tracker for editorial seed

problem_details       -- type-specific: severity, status, category, lat/lng
-- (solution_details and story_details land in their own phases)
```

**Why this shape:**

1. **One shareable URL pattern.** `/[locale]/{problems|solutions|stories|ideas}/[slug]`.
   Slug is globally unique on `posts`. Type-prefixed routes give clean SEO and
   mental models. If a slug is fetched under the wrong type, we 301 to the
   correct type.
2. **One Open Graph generator** for all post types. One JSON-LD generator
   that picks `CreativeWork` / `HowTo` / `Article` based on type.
3. **One reaction infra** (upvote, downvote, save = save-for-later, like).
4. **One media pipeline** (Supabase Storage, EXIF-stripped, public + private
   buckets with RLS).
5. **One moderation surface** — flags, audit log, scoped roles work
   identically regardless of post type.
6. **Strongly typed where it matters** — `problem_details.severity` is a real
   column with a real check constraint, not a JSON field.
7. **Future features are additive, not restructuring:**
   - Solutions: add `solution_details` sidecar + nullable `solution_details.problem_post_id` FK.
   - Comments: `post_comments` table; `posts.comment_count` counter already provisioned.
   - Embeddings (semantic search, recommendations): `post_embeddings (post_id, embedding vector(1536))`. pgvector extension enabled in P1 so this is purely additive.
   - Voice input (Bhashini): `posts.source_modality='voice'` + `post_media.transcript`. Columns exist from P1.
   - Circles / projects: nullable `circle_id`, `project_id` on `posts` when those tables land.
   - Graph relationships (`causes`, `duplicate_of`, `related_to`): `post_relations` join table; lands P2 with the relation UI on the detail page (no orphan tables without UI).
   - Hierarchical categories table: P3, when current TS-enum (15 buckets) shows real pain.

## Hyperlocal first

- `posts.locality_id` FK to existing `localities` (the 11 pilot zones).
  Null = pan-India.
- `problem_details` carries `pincode`, `lat`, `lng` directly. We deliberately
  do **not** build a Country→State→District→City admin hierarchy table yet —
  pilot footprint is too small to justify it. Lands P5 when we cross 3 states.

## Tags + categories — pragmatic over pure

- **Categories** = a TS enum of 15 buckets (waste, water, sanitation, health,
  education, public_safety, transport, energy, housing, livelihood,
  environment, women_safety, child_welfare, governance, other). Promoted to
  a hierarchical `categories` table in P3 only when the enum hurts.
- **Tags** = `posts.tags text[]` with a GIN index. Suggested vocabulary in
  the UI; free-form additions allowed. Promoted to a `tags` table only if
  vocabulary explodes.
- **Synonyms** (garbage ↔ waste ↔ kachra ↔ कचरा) = JSON file in
  `packages/validators`, expanded client-side before the search query.
  Promoted to a table later.

This is a deliberate "start small, promote when it hurts" stance. We
explicitly rejected the temptation to ship categories + tags + graph +
embeddings tables in P1 — that's pre-PMF over-engineering and breaks our
"one table + RLS + UI per PR" rule.

## Moderation model

Three roles:

- **super_admin** — every permission everywhere. Granted only via SQL by founders.
- **content_admin** — every content action everywhere. Cannot grant roles.
- **moderator** — scoped on any combination of:
  - `locality_id` (e.g., Auroville moderator)
  - `source_language` (e.g., Hindi-language moderator)
  - `category` (e.g., women_safety moderator)
  - Empty scope = "all within that dimension."

Authorization helper `can_moderate(user_id, post_id)` is a SQL function
called from RLS policies. RLS — not app code — is the enforcement boundary
(our hard rule #1).

**Auto-hide:** ≥ 3 distinct user flags within 24h flips
`posts.moderation_status='under_review'` and removes from public list.
Moderator can restore (`unhide`) or escalate (`remove`). Every action lands
in `post_moderation_actions` (append-only audit log) — source of truth for
disputes and DPDP Act compliance.

**Featuring:** `post_features` table, always time-boxed (no permanent pins),
scoped to homepage / locality / category / tag with priority ordering.

## Duplicate detection + merge (built into P1)

India-scale problem: same issue gets posted 50 times. We dedup at create
time, not after fragmentation has set in.

- `posts.canonical_post_id` — if set, this post is a duplicate; detail
  view 301s to canonical.
- `post_duplicate_suggestions` — heuristic (`pg_trgm` similarity > 0.6,
  same locality + category, last 90 days) writes suggestions.
- `/new` UI surfaces matches **before publish**: "We found N similar
  problems near you — [Add to existing] / [Mine is different]."
- Author can merge within same category; cross-category merge needs
  moderator. Reactions, shares, and views roll up to canonical.
- AI-source suggestions (embeddings) land P3 — heuristic source covers
  P1.

## Weighted flag thresholds (anti-suppression)

The naïve "≥3 flags = hide" rule is vulnerable to coordinated suppression
in Indian civic content. Replaced with a weighted model:

| Reporter tier | Flag weight            |
| ------------- | ---------------------- |
| anon          | 1                      |
| member_free   | 2                      |
| member_paid   | 3                      |
| trusted       | 5                      |
| moderator+    | 10000 (immediate hide) |

Auto-hide when weighted sum within 24h ≥ resolved threshold from
`system_thresholds` (default 10). 5 anon flags = 5 points → no hide.
3 trusted flags = 15 → hide. 1 mod = immediate hide.

**Threshold scoping** uses a 4-priority lookup: `(locality, category)` >
`(locality, null)` > `(null, category)` > `(null, null)`. **Sensitive
categories** (`women_safety`, `child_welfare`, `illegal`, marked in a
small `category_meta` table) have a guardrail: locality-scoped rows can
only _tighten_ relative to the global default, never relax. Editable by
a new `limits_admin` role (rename of the proposed `rate_limit_admin` —
now covers both rate limits and thresholds).

## Tag canonicalization registry (built into P1)

Free-form `posts.tags text[]` survives, but every insert flows through
a `tag_registry` that:

- Silently rewrites known aliases (`kachra` → `waste`).
- Auto-creates `status='suggested'` rows for unknown tags with usage counts.
- Lets `content_admin` (only — not scoped moderators) approve / merge /
  deprecate from a queue UI.
- Stores per-locale display labels so the same canonical tag renders
  correctly in en/hi/ta/bn/as.

Seeded with 12 canonical tags + their hi/ta aliases on day one.

## Stakeholder mapping → P1.5 (own phase)

Expert-recommended "Who can help solve this" panel
(government / NGO / community / volunteer mapping per post, with
routing, accountability timers, and response tracking) is the
differentiator that turns SevaPremi from a complaint feed into an
action platform.

**Deliberately deferred to P1.5** (one focused PR, ~1 week after P1
ships, while we collect real user feedback). Reasoning:

- P1 is already 19 tables; adding stakeholders pushes review burden
  past one-person-can-review.
- Stakeholders need real-world data sourcing (50–100 verified gov +
  NGO contacts across 11 pilot localities) — non-engineering effort
  that shouldn't block P1 schema.
- No architectural decision in P1 is _forced_ by deferring it; P1.5
  is purely additive (new tables + joins to `posts`).
- Ship P1 to Live → real user feedback → informs P1.5 priorities.

## Tiers, rate limits, and the funnel

User tier is **derived, not stored**. SQL function `get_user_tier()` cached
in the JWT for 5 min:

- `anon` (no session) → `member_free` (verified) → `member_paid` (active
  membership in `wallets`) → `trusted` (rep ≥ 500, account ≥ 30d, no
  upheld flags in 90d, auto-promoted nightly) → `moderator` →
  `content_admin` → `super_admin`.

**Tier also gates content view limits**: anon sees 10 full posts then a
soft signup wall (rest as previews). This is the funnel from anon → free
→ paid.

**Rate limits are runtime-editable.** A `rate_limit_policies` table holds
the `(tier, action) → (limit, window)` matrix; `super_admin` and a new
`rate_limit_admin` role can edit live with no deploy. Seeded matrix:

| action       | anon        | free   | paid    | trusted | mod+ |
| ------------ | ----------- | ------ | ------- | ------- | ---- |
| create_post  | —           | 3/d    | 10/d    | 30/d    | ∞    |
| comment (P2) | —           | 20/d   | 100/d   | 500/d   | ∞    |
| flag         | 3/d per IP  | 10/d   | 30/d    | 100/d   | ∞    |
| share_record | 50/d per IP | 200/d  | 500/d   | 2000/d  | ∞    |
| upload_bytes | —           | 10MB/d | 100MB/d | 500MB/d | ∞    |

Enforcement is Supabase-only — no Redis. Authed actions derive counts
from existing tables (e.g., "posts created today" is just an indexed
count). Anonymous IP-bucketed actions use a small `rate_limit_counters`
table. Migration to Upstash Redis only if p95 rate-check > 10ms or DAU

> 20K. Neither will happen in 2026.

**Reputation** = `net_upvotes + 2×saves + 3×shares − 50×upheld_flags`.
Recomputed nightly. **No decay in P1**; 12-month half-life evaluated in
P3 only if leaderboards stagnate with inactive users.

## Cold-start follow-on: virtual gifts, challenges, share attribution

- **Virtual gifts only.** Badges, "thank you" stickers, public kudos
  counter. No monetary tipping — would conflict with the non-custody
  hard rule (SevaPremi would momentarily hold creator funds, triggering
  RBI Payment Aggregator licensing). Virtual gifts land in P3.
- **Challenges + leaderboards** ("fastest to 100 likes," escalating
  bars) — deferred to P3. P1 collects every raw signal needed
  (reactions, shares, attributions, view counts) so the engine is purely
  additive.
- **Share attribution** — every share generates a `ref_code` embedded as
  `?ref=` in the share URL. First-touch cookie (set only after consent)
  attributes signups within **10 days** back to the original sharer via
  `share_attributions`. Authors see aggregate counts; raw chains visible
  only to super_admin.

## Personalization without surveillance

A single `user_interests` table holds an aggregated profile per user
(top categories, tags, localities, languages, derived reading-level).
Recomputed **nightly** from existing reaction + view + authorship data.
**No per-event view log** in P1 — that's a privacy/storage trap we
explicitly avoided. If ML ever needs event-level data, add
`post_view_events` in P3 with a 90-day retention policy.

View counter on `posts.view_count` is incremented server-side, throttled
to one increment per (user_or_ip, post, day). Bots excluded by user-agent.

User-facing controls live at `/[locale]/settings/personalization`:
view inferred interests, edit, reset, opt out. DPDP requirement —
linked from the cookie consent banner.

## DPDP Act compliance baked in

- Cookie consent banner first visit, three-tier (essential / personalization /
  attribution). No personalization or attribution data collected without consent.
- Consent persisted in `consent` cookie + `profiles.consent_jsonb`,
  withdrawable from `/[locale]/settings/privacy`.
- All audit / consent / moderation actions append-only.
- User data export script (P2) — must be ready before user volume warrants it.
- Anonymous reporting allowed (`post_flags.reporter_id` nullable, IP-rate-limited).
- Geo-block per state via `posts.geo_blocked_in text[]` for IT Rules 2021
  takedown compliance — moderator UI ships in P1.

## Accessibility — DB-enforced, not just UI

`post_media` has a check constraint:

- Image rows must have `alt_text` (≥ 3 chars).
- Video rows must have either captions (WebVTT path) or transcript.
- Audio rows must have transcript.

Zod blocks at upload commit; Postgres blocks if Zod is bypassed. This
is non-negotiable for civic content reaching low-vision and Deaf users.

## Engagement counters

All counters live denormalized on `posts`: `like_count`, `up_count`,
`down_count`, `save_count`, `share_count`, `comment_count`, `flag_count`.
Maintained by Postgres triggers on the source tables. List views read
counters directly — no N+1, no aggregation queries.

## Cold-start: editorial seed (Test + Live)

We will not ship Live with a blank database. Approach:

- 25–30 **real** problems sourced from news / field reports, attributed in
  the body ("Sourced from The Hindu, 2026-04-12, [link]").
- Owned by a dedicated `editorial@sevapremi.in` profile. `is_editorial=true`.
- UI badge: "Editorial seed — claim this problem to take ownership."
  Authed users can **adopt** an editorial problem in one click → transfers
  `author_id`, clears `is_editorial`, logs to `ai_interactions`.
- Idempotent on slug. Live seed gated by env flag, recorded once in
  `seed_runs`.

This avoids the "fake content on Live" trust problem while solving cold-start
and giving us a built-in engagement hook.

## Search (phased)

- **P1:** Postgres `tsvector` + GIN on `post_i18n.search_tsv`, GIN on
  `posts.tags`, synonym JSON map. Locale-aware with source_lang fallback.
- **P2:** "Related posts" panel powered by `post_relations` (human-asserted)
  - same-locality + shared-tags heuristics.
- **P3:** pgvector semantic search on `post_embeddings`. AI Gateway (Haiku
  4.5) generates embeddings async via `ai_suggestions`. Re-rank by locality
  distance.
- **P4+:** Map view, AI intent → category mapping, dedup suggestions.

## RLS — the non-negotiable

Hard rule #1 in this repo: every table ships with RLS policies and negative
tests in the same PR. Agent identities have **zero** INSERT/UPDATE on domain
tables — agentic writes go through a separate `ai_suggestions` queue
requiring human accept.

P1 ships 13 explicit negative RLS tests (anonymous insert denied, cross-user
update denied, scoped moderator out-of-scope action denied, etc.). All must
fail before code, pass after.

## Storage — Supabase Storage, not Vercel Blob

Chose Supabase Storage over Vercel Blob because Storage policies use the
same `auth.uid()` RLS model as our tables, keeping the security surface
unified. Two buckets: `post-media` (public read, authed write) and
`post-media-private` (signed URLs only). EXIF stripped via `sharp` on the
server before commit.

## SEO + sharing

- Canonical + hreflang on every public route, all locales.
- JSON-LD per type on detail pages.
- Sitemap regenerated on revalidate; includes all public posts.
- Dynamic Open Graph image per post via Next.js `opengraph-image.tsx`
  (one universal generator, reads first `post_media`, overlays title +
  locality + type badge).
- Filter URLs are shareable but `noindex,follow`; canonical strips filter
  params. Lighthouse budget: LCP < 2.5s on India 4G profile, enforced in CI.

## What we are explicitly NOT building in P1

- Comments (`post_comments`) — P2.
- Graph relations (`post_relations`) — P2.
- Embeddings / semantic search — P3 (pgvector extension installed in P1).
- Bhashini voice transcription wire-up — P2 (column ready in P1).
- AI pre-checks (Haiku 4.5 spam/abuse classifier before publish) — P2.
- Circles / projects domain — own phases (P4).
- Hierarchical categories table — P3.
- Admin location hierarchy (states/districts) — P5.
- Reputation decay (12-month half-life) — P3 if needed.
- Per-event view log (`post_view_events`) — P3 if ML needs it.
- Challenges, leaderboards, badges — P3 (raw data collected in P1).
- Virtual gifts — P3.
- Monetary tipping — out indefinitely (non-custody hard rule).
- Appeal workflow UI for removed content — P2 (audit log lands P1).
- Migration to Upstash Redis for rate limits — only if scale demands it.

---

## Questions for the expert

1. **The Option C shell vs. pure separation** — does the shared shell hold
   up for a 3-year horizon, or do you see types diverging enough that
   sidecars become a tax? Specifically: solutions will likely have
   workflow state (proposed → committed → in_progress → completed → audited),
   funding linkages, multiple contributors. Does that still belong on the
   `posts` shell with a `solution_details` sidecar, or break out?
2. **Editorial seed adopt flow** — any abuse vector we are missing? E.g.,
   user adopts then deletes; user adopts to redirect attention; coordinated
   adopt-bombing of a category.
3. **Moderator scope model** — is the AND-of-non-null-scopes model intuitive
   for moderators? (`locality=Auroville, category=null, language=null` =
   all categories + all languages within Auroville.) Or do we need explicit
   scope rows per-permission?
4. **Auto-hide threshold** (≥3 distinct flags in 24h) — too aggressive? Too
   lax? Should it scale with post age / post engagement?
5. **Tags as `text[]` vs. join table at our scale** — we're starting with
   text[]. Pain points before promotion?
6. **DPDP Act considerations** — anything in the shape (especially
   `post_share_events.ip_hash`, `post_flags.reporter_id` nullable, audit
   log retention) that would create compliance friction?
7. **What did we miss?** — the founder explicitly asked.

---

## Appendix: full table inventory (P1)

| Table                        | Purpose                                             | Owner principle                              |
| ---------------------------- | --------------------------------------------------- | -------------------------------------------- |
| `posts`                      | Shareable shell                                     | author_id (RLS)                              |
| `post_i18n`                  | Per-locale title + body                             | inherits from posts                          |
| `post_media`                 | Images / video / audio (a11y check constraint)      | inherits from posts                          |
| `post_reactions`             | up/down/save/like                                   | user_id (RLS)                                |
| `post_share_events`          | Append-only share log                               | public insert, author read                   |
| `share_attributions`         | 10-day referral chain → signup                      | super_admin read raw, author reads aggregate |
| `post_flags`                 | User reports (anonymous allowed)                    | reporter or anonymous                        |
| `post_moderation_actions`    | Audit log                                           | append-only, mod write                       |
| `post_revisions`             | Edit history (moderation evidence)                  | append-only                                  |
| `moderator_roles`            | Scoped permissions                                  | super_admin grants                           |
| `post_features`              | Time-boxed pinning                                  | content_admin / scoped mod                   |
| `rate_limit_policies`        | Runtime-editable limits                             | super_admin / rate_limit_admin               |
| `rate_limit_counters`        | IP-bucketed counters (anon only)                    | system                                       |
| `user_interests`             | Aggregated personalization profile                  | user (edit/reset/opt-out)                    |
| `seed_runs`                  | Idempotency tracker                                 | system                                       |
| `post_duplicate_suggestions` | Heuristic + future AI dedup queue                   | scoped moderator review                      |
| `tag_registry`               | Canonical tag vocabulary + aliases                  | content_admin approves                       |
| `system_thresholds`          | Tunable numbers, scoped, sensitive-category guarded | super_admin / limits_admin                   |
| `category_meta`              | Per-category sensitivity flag                       | super_admin                                  |
| `problem_details`            | Type-specific (severity, status, category, geo)     | inherits from posts                          |

Plus: `pgvector` extension enabled (no embeddings table yet).

Migration: `supabase/migrations/20260424000003_posts_and_problems.sql`,
applied to SevaPremi-Test and SevaPremi-Live in the same PR.
