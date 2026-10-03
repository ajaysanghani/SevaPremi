# [P1/posts] Universal `posts` shell + `problems` as the first type

**Phase:** 1 — foundational. Locks the shape we live with for years.
**Branch:** `p1/posts-problems`
**Apply migrations to:** SevaPremi-Test AND SevaPremi-Live.
**Status:** approved by Ajay 2026-04-24.

## Why this PR is bigger than "one table"

We are deciding the post architecture once. Problems, solutions, ideas, stories
all share the same shareable atom (`posts`) with type-specific sidecars. Doing
this right now is a 1-day call; retrofitting in 3 months is a 2-week call.
Hard rule #7 ("one table per PR") is consciously broken here, justified in the
PR body.

## North-star product flow (expert-validated)

```
Problem → Ideas → Solution → Stakeholders → Actions → Updates → Impact → Story
```

We are **not** building a posting platform. We are building a system that
moves problems toward resolution. P1 ships the left edge (Problem) with
the data shape that supports the rest:

- `posts.type` already holds `problem|solution|idea|story` (left + right edges).
- `problem_details.status` ships the lifecycle in P1: `reported → acknowledged → in_progress → resolved → closed`.
- Stakeholders → P1.5. Asks (volunteers/funds/expertise/materials) → P2. Impact updates with proof → P3.

Every P1 decision is checked against this flow: does it block or enable
the journey from a posted problem to a verified outcome?

## Tables (this PR)

### `posts` — the shareable shell

```
id              uuid pk default gen_random_uuid()
type            text not null check (type in ('problem','solution','idea','story'))
slug            text unique not null                   -- globally unique across types
author_id       uuid not null references profiles(id)
locality_id     uuid null references localities(id)    -- null = pan-India
source_lang     text not null                          -- BCP-47
source_modality text not null default 'text'
                check (source_modality in ('text','voice','image_ocr'))
visibility      text not null default 'public'
                check (visibility in ('public','unlisted','private'))
moderation_status text not null default 'visible'
                check (moderation_status in
                  ('visible','under_review','hidden','removed'))
is_editorial         boolean not null default false
adopted_from_editorial boolean not null default false  -- persists after adopt
adopted_at           timestamptz null
adopted_by           uuid null references profiles(id)
flag_count           int not null default 0       -- denormalized
view_count      int not null default 0       -- denormalized, throttled increment
edited_at       timestamptz null              -- last user edit (for moderation diffs)
geo_blocked_in  text[] not null default '{}'  -- ISO state codes; IT Rules 2021
canonical_post_id uuid null references posts(id)  -- if set, this post is a duplicate
tags            text[] not null default '{}'
-- denormalized counters, maintained by triggers:
like_count      int not null default 0
up_count        int not null default 0
down_count      int not null default 0
save_count      int not null default 0
share_count     int not null default 0
comment_count   int not null default 0
created_at      timestamptz not null default now()
updated_at      timestamptz not null default now()
```

Indexes: `(type, created_at desc)`, `(locality_id, type)`, GIN on `tags`,
unique on `slug`.

### `post_i18n`

```
post_id   uuid references posts(id) on delete cascade
locale    text not null
title     text not null
body      text not null
search_tsv tsvector generated always as
  (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(body,''))) stored
primary key (post_id, locale)
```

GIN index on `search_tsv`.

### `post_media`

```
id            uuid pk default gen_random_uuid()
post_id       uuid references posts(id) on delete cascade
kind          text not null check (kind in ('image','video','audio'))
storage_path  text not null                       -- supabase storage path
public_url    text null                           -- if public bucket
width         int null
height        int null
duration_s    int null
alt_text      text null                            -- required for image (Zod-enforced)
captions_path text null                            -- WebVTT path for video
transcript    text null                           -- voice/audio transcript
position      int not null default 0
created_by    uuid not null references profiles(id)
created_at    timestamptz not null default now()
constraint media_a11y check (
  (kind = 'image' and alt_text is not null and length(alt_text) >= 3)
  or (kind = 'video' and (captions_path is not null or transcript is not null))
  or (kind = 'audio' and transcript is not null)
)
```

Accessibility is DB-enforced (constraint above) AND Zod-enforced before
upload commit. Publish blocked if any media row would violate.

### `problem_details` — type-specific sidecar

```
post_id      uuid pk references posts(id) on delete cascade
category     text not null      -- TS enum (P1); promote to table in P3
severity     smallint not null check (severity between 1 and 5)
status       text not null default 'reported'
             check (status in
               ('reported','acknowledged','in_progress','resolved','closed'))
             -- expert-recommended lifecycle (2026-04-24 review)
             -- 'reported' = posted, no authority response yet
             -- 'acknowledged' = stakeholder/authority confirmed seeing it
             -- 'in_progress' = active work by responsible party
             -- 'resolved' = work complete, awaiting verification
             -- 'closed' = verified resolved (or archived as won't-fix)
status_changed_at timestamptz not null default now()
status_changed_by uuid null references profiles(id)
pincode      text null
lat          numeric(9,6) null
lng          numeric(9,6) null
```

### `post_reactions`

```
post_id    uuid references posts(id) on delete cascade
user_id    uuid references profiles(id) on delete cascade
kind       text not null check (kind in ('up','down','save','like'))
created_at timestamptz not null default now()
primary key (post_id, user_id, kind)
```

Trigger maintains `posts.up_count` / `down_count` / `save_count` / `like_count`.

### `post_flags` — user-reported content

```
id          uuid pk default gen_random_uuid()
post_id     uuid references posts(id) on delete cascade
reporter_id uuid null references profiles(id)        -- null = anonymous
reason      text not null check (reason in
              ('spam','abuse','misinformation','off_topic',
               'duplicate','illegal','other'))
note        text null
status      text not null default 'open'
            check (status in ('open','reviewing','upheld','dismissed'))
created_at  timestamptz not null default now()
resolved_by uuid null references profiles(id)
resolved_at timestamptz null
```

**Weighted auto-hide** (replaces naïve "≥3 distinct flags" rule):

```
flag_weight(reporter_tier) returns int:
  anon          → 1
  member_free   → 2
  member_paid   → 3
  trusted       → 5
  moderator     → 10000  (effective immediate hide)
  content_admin → 10000
  super_admin   → 10000
```

Trigger on `post_flags` insert recomputes the **weighted sum within
rolling 24h** for the post. If sum ≥ resolved threshold for
`(post.locality_id, post.category)` from `system_thresholds`
(key=`auto_hide_weighted_flags`), set
`posts.moderation_status='under_review'` and remove from public list.

Default threshold seeded at **value=10**. Examples:

- 5 anon flags = 5 points → no hide.
- 3 trusted flags = 15 points → hide.
- 1 moderator flag → immediate hide.
- 4 paid + 2 anon = 14 points → hide.

Coordinated low-tier suppression is harder; moderators retain override.

### `post_moderation_actions` — audit log (append-only)

```
id           uuid pk default gen_random_uuid()
post_id      uuid references posts(id) on delete cascade
moderator_id uuid not null references profiles(id)
action       text not null check (action in
               ('hide','unhide','remove','restore','feature',
                'unfeature','warn_author','adopt_editorial'))
reason       text null
created_at   timestamptz not null default now()
```

Never updated, never deleted. Source of truth for disputes / appeals.

### `moderator_roles` — scoped permissions

```
user_id     uuid references profiles(id) on delete cascade
role        text not null check (role in
              ('super_admin','content_admin','moderator','limits_admin'))
scope_locality_id uuid null references localities(id)
scope_language    text null                   -- BCP-47
scope_category    text null                   -- matches PROBLEM_CATEGORIES
-- role check constraint includes:
--   'super_admin' | 'content_admin' | 'moderator' | 'limits_admin'
granted_by  uuid not null references profiles(id)
granted_at  timestamptz not null default now()
revoked_at  timestamptz null
primary key (user_id, role, scope_locality_id, scope_language, scope_category)
```

Rules:

- `super_admin`: all scope columns null = all permissions everywhere.
- `content_admin`: all scope columns null = all content actions everywhere.
- `moderator`: at least one scope column non-null. Empty scope columns
  mean "all" within that dimension. e.g. `scope_locality_id=Auroville,
scope_category=null, scope_language=null` = all categories + all
  languages within Auroville.

Authorization helper `can_moderate(user_id, post_id)` is a SQL function
called from RLS policies on `posts` UPDATE (for hide/remove) and on
`post_moderation_actions` INSERT.

### `post_features` — pinning / promotion

```
id           uuid pk default gen_random_uuid()
post_id      uuid references posts(id) on delete cascade
scope        text not null check (scope in
               ('homepage','locality','category','tag'))
scope_value  text null                   -- locality_id / category / tag
priority     int not null default 0      -- higher = shown first
starts_at    timestamptz not null default now()
ends_at      timestamptz not null         -- featuring is always time-boxed
featured_by  uuid not null references profiles(id)
reason       text null
created_at   timestamptz not null default now()
```

Index: `(scope, scope_value, ends_at)`. Index queries filter
`now() between starts_at and ends_at`. Featuring is always time-boxed —
no permanent pins.

### `post_share_events`

```
id          uuid pk default gen_random_uuid()
post_id     uuid references posts(id) on delete cascade
channel     text not null                          -- whatsapp|x|facebook|copy|other
user_id     uuid null references profiles(id)
ip_hash     text null                              -- sha256(ip + daily salt)
created_at  timestamptz not null default now()
```

Trigger maintains `posts.share_count`.

### `post_revisions` — edit history (audit + moderation evidence)

```
id          uuid pk default gen_random_uuid()
post_id     uuid references posts(id) on delete cascade
locale      text not null                    -- which post_i18n row was edited
editor_id   uuid not null references profiles(id)
title_before text not null
body_before  text not null
edited_at   timestamptz not null default now()
reason      text null
```

Append-only. Trigger on `post_i18n` UPDATE writes the prior values here
before mutation. Visible to author + scoped moderators.

### `share_attributions` — referral chain (10-day window)

```
share_event_id uuid pk references post_share_events(id) on delete cascade
ref_code       text unique not null         -- short token in share URL
attributed_user_id uuid null references profiles(id)  -- filled if signup within window
attributed_at  timestamptz null
```

Flow: every share generates a `ref_code` (8-char nanoid) embedded in the
share URL as `?ref=<code>`. First-touch cookie set on visit (with consent).
On signup within **10 days**, server action fills `attributed_user_id` +
`attributed_at`. After 10 days, no attribution recorded; rows persist for
analytics but the cookie expires. Cookie set only after consent banner
accept.

### `user_interests` — aggregated personalization profile

```
user_id          uuid pk references profiles(id) on delete cascade
top_categories   text[] not null default '{}'
top_tags         text[] not null default '{}'
top_localities   uuid[] not null default '{}'
preferred_langs  text[] not null default '{}'
reading_level    text null   -- short|medium|long, derived from dwell time
opted_out        boolean not null default false  -- DPDP user override
updated_at       timestamptz not null default now()
```

Computed nightly by a job aggregating `post_reactions` + view counter +
posts authored. User can edit / reset / opt out from
`/[locale]/settings/personalization`. **No per-event log** — only the
aggregated profile exists in P1. If we ever need event-level data for ML,
add `post_view_events` in P3 with a 90-day retention policy.

### `rate_limit_policies` — admin-editable limits

```
id          uuid pk default gen_random_uuid()
tier        text not null check (tier in
              ('anon','member_free','member_paid','trusted',
               'moderator','content_admin','super_admin'))
action      text not null    -- 'create_post','flag','share','upload_bytes','comment'
limit_value int not null
window_sec  int not null     -- e.g., 86400 for daily
notes       text null
updated_by  uuid not null references profiles(id)
updated_at  timestamptz not null default now()
unique (tier, action)
```

Editable by `super_admin` and a new `rate_limit_admin` role (added to
`moderator_roles.role` check constraint). App reads with 60s in-process
cache. No deploy needed to tune.

Seeded with the matrix in the **Tiers + rate limits** section below.

### `rate_limit_counters` — IP-bucketed counters (anonymous actions only)

```
subject_key  text not null         -- 'ip:<sha256>' or 'user:<uuid>' fallback
action       text not null
window_start timestamptz not null  -- bucketed (truncated to window)
count        int not null default 0
primary key (subject_key, action, window_start)
```

Used only for anonymous IP-bucketed actions (anon flag, anon share record).
Authed actions derive counts from existing tables (Pattern A — see
**Rate limit enforcement** below). Cleanup: pg_cron nightly delete of
`window_start < now() - interval '7 days'`.

### `post_duplicate_suggestions` — dedup at scale

```
id                     uuid pk default gen_random_uuid()
post_id                uuid references posts(id) on delete cascade
suggested_canonical_id uuid references posts(id) on delete cascade
score                  numeric(4,3) not null   -- pg_trgm similarity 0..1
source                 text not null check (source in ('heuristic','user','ai'))
suggested_by           uuid null references profiles(id)
status                 text not null default 'open'
                       check (status in ('open','accepted','rejected'))
created_at             timestamptz not null default now()
resolved_by            uuid null references profiles(id)
resolved_at            timestamptz null
unique (post_id, suggested_canonical_id)
```

**Heuristic:** `pg_trgm` similarity on `title + body` (current locale)
within same locality + same category, last 90 days. Score > 0.6 → write a
suggestion. Runs in the create-post server action so duplicates surface
**before** publish.

**Merge rules:**

- Author of duplicate may merge into canonical **only if same category**.
- Cross-category merges require moderator (prevents silly merges).
- On merge: set `posts.canonical_post_id`, mark duplicate
  `moderation_status='hidden'`, transfer `post_reactions` to canonical
  (de-dup by user_id+kind), re-sum denormalized counters.
- Detail page of duplicate 301s to canonical.
- Canonical detail page shows **"Merged from N reports"** label with
  reporter count + first/latest report dates.
- "View original reports" expand → collapsed read-only list of merged
  duplicates (original title, locality, anonymized reporter, date).
  Prevents trust loss from silent merges. Merged duplicates queryable
  via reverse lookup on `canonical_post_id`.

### `tag_registry` — canonicalize tags from day one

```
canonical_tag      text pk                       -- 'waste'
display_label_i18n jsonb not null default '{}'   -- { en, hi, ta, ... }
aliases            text[] not null default '{}'  -- ['garbage','kachra','कचरा']
category           text null
status             text not null default 'suggested'
                   check (status in ('active','suggested','deprecated'))
replaces_with      text null references tag_registry(canonical_tag)
                   -- only for status='deprecated'
usage_count        int not null default 0
approved_by        uuid null references profiles(id)
approved_at        timestamptz null
created_at         timestamptz not null default now()
```

**Behavior:**

- Trigger on `posts` insert/update: for each tag, normalize via
  `tag_registry`. If alias of an active canonical → silently rewrite.
  If deprecated → rewrite to `replaces_with`. If unknown → upsert as
  `status='suggested'` and increment `usage_count`.
- `/new` UI: typeahead from active first, suggested second. Banner if
  user types an alias: "Looks like 'kachra' — use 'waste'?"
- Approval: `content_admin` only (not scoped moderators) — keeps the
  vocabulary coherent across India.
- Seed with the 12 P1 canonical tags + their hi/ta aliases on day one.

### `system_thresholds` — tunable numbers, scoped

```
id                 uuid pk default gen_random_uuid()
key                text not null    -- 'auto_hide_weighted_flags', etc.
scope_locality_id  uuid null references localities(id)
scope_category     text null
value              int not null
notes              text null
updated_by         uuid not null references profiles(id)
updated_at         timestamptz not null default now()
unique (key, scope_locality_id, scope_category)
```

**Lookup priority:**

For a post in locality L + category C, the resolver checks rows in this
order, returning the first match:

1. `(L, C)` — exact locality + category
2. `(L, null)` — exact locality, any category
3. `(null, C)` — any locality, exact category
4. `(null, null)` — global default

**Sensitive-category protection:** the categories `women_safety`,
`child_welfare`, `illegal` are flagged `sensitive=true` (in a small
`category_meta` lookup, also seeded). For these, the **global default
(priority 4) is the floor**: locality-scoped rows can only _tighten_
(lower auto-hide threshold = easier to hide), never relax. Enforced by
trigger on `system_thresholds` insert/update.

**For non-sensitive categories**, locality scope wins as expected
(priority 1 > 2 > 3 > 4).

Editable by `super_admin` and `limits_admin` (renamed from the proposed
`rate_limit_admin` — now manages both rate limits and thresholds).

### `category_meta` — small lookup for sensitivity flag

```
category    text pk    -- matches PROBLEM_CATEGORIES
sensitive   boolean not null default false
notes       text null
```

Seeded: `women_safety`, `child_welfare`, `illegal` → `sensitive=true`.
Other 12 → `sensitive=false`. Editable by `super_admin` only.

### `seed_runs` — idempotent seed tracking

```
seed_name    text pk          -- 'editorial-problems-v1'
ran_at       timestamptz not null default now()
ran_by       text not null    -- 'ci' | 'manual:<email>'
row_count    int not null
```

### Extension

`create extension if not exists vector;` — enables pgvector now so P3
embeddings table is a pure additive migration.

## RLS

`posts`:

- SELECT: `visibility = 'public'` OR `auth.uid() = author_id`.
- INSERT: `auth.role() = 'authenticated'` AND `auth.uid() = author_id`.
- UPDATE: `auth.uid() = author_id`. Editorial adopt: special policy
  `is_editorial = true` allows `created_by` transfer to `auth.uid()` once
  (one-shot, enforced in trigger).
- DELETE: deny. Soft-delete via `visibility='private'` or status.

`post_i18n`, `post_media`, `problem_details`: ownership inherited via
`post_id → posts.author_id`.

`post_reactions`: SELECT public; INSERT/DELETE only `auth.uid() = user_id`.

`post_share_events`: INSERT public (anyone can record a share); SELECT only
authors on their own posts (and admins later).

**Agent identity:** zero INSERT/UPDATE grants on any of the above. Agent
writes go through `ai_suggestions` (future PR).

### Negative tests (TS-level, must fail before code, pass after)

1. Anonymous INSERT on `posts` → denied.
2. Authed INSERT with `author_id ≠ auth.uid()` → denied.
3. Authed UPDATE on someone else's post → denied.
4. Any client DELETE on `posts` → denied.
5. Authed user adopting an editorial post twice → second adopt denied.
6. Anonymous SELECT on `visibility='private'` post → denied.
7. Reaction INSERT with `user_id ≠ auth.uid()` → denied.
8. Direct INSERT into `problem_details` for a post not owned by user → denied.
9. Non-moderator UPDATE of `posts.moderation_status` → denied.
10. Moderator scoped to Auroville hides a Tiruvannamalai post → denied.
11. Moderator scoped to category=`waste` hides a `health` post → denied.
12. Anonymous flag accepted (reporter_id null) → allowed; rate-limited per IP.
13. `post_features.ends_at` in the past → not surfaced in featured queries.
14. Image upload without `alt_text` → DB constraint denies; Zod denies earlier.
15. `geo_blocked_in` containing user's state → post not returned in list.
16. `user_interests.opted_out=true` → personalized ranking falls back to recency.
17. Share without consent cookie → `share_event` recorded, attribution row not created.
18. Free-tier user creating 4th post in 24h → server action returns 429.
19. 5 anon flags do not cross weighted threshold (5 < 10) → no auto-hide.
20. 1 moderator flag → immediate auto-hide.
21. Author of duplicate cross-category-merging → denied; mod required.
22. Locality-scoped threshold attempting to _relax_ a sensitive category → denied.
23. Tag alias 'kachra' on insert → silently rewritten to canonical 'waste'.
24. Suggested-tag approval by scoped moderator (not content_admin) → denied.

## Storage

Two Supabase Storage buckets:

- `post-media` — public read, authed write. RLS on `storage.objects`:
  insert requires `auth.uid()` matches `created_by` of the parent
  `post_media` row.
- `post-media-private` — signed URLs only (for sensitive content; not used
  in P1 UI but bucket created so policies are in place).

EXIF stripped server-side via `sharp` before commit.

## TS enums (P1)

`packages/validators/src/post-enums.ts`:

```ts
export const PROBLEM_CATEGORIES = [
  'waste',
  'water',
  'sanitation',
  'health',
  'education',
  'public_safety',
  'transport',
  'energy',
  'housing',
  'livelihood',
  'environment',
  'women_safety',
  'child_welfare',
  'governance',
  'other',
] as const;

export const TAG_VOCABULARY = [
  'urban',
  'rural',
  'health',
  'water',
  'waste',
  'education',
  'women',
  'children',
  'infra',
  'gov-gap',
  'tourism',
  'air',
] as const; // suggestions only; free-form additions allowed
```

## UI (this PR)

### Routes

- `/[locale]/problems` — index. Server Component. Filters: locality,
  category, severity, free-text. View toggle: **list ↔ card**. Cards have
  expand/shrink (client component, no fetch). Pagination via cursor on
  `created_at`. JSON-LD `ItemList`.
- `/[locale]/problems/new` — Client Component. RHF + Zod. Fields: title,
  body, category, severity, locality (autocomplete), pincode, optional
  lat/lng (geolocation button), photo/video upload (multi), source_lang
  (defaults to current locale). Voice input button — P1 ships UI hook
  that records audio and uploads to `post_media` with `kind='audio'`;
  Bhashini transcription wires in P2 (column exists, value null for now).
  **Inline duplicate check:** after title + locality + category set,
  server action queries `pg_trgm` similarity; if matches found, modal
  shows: "We found N similar problems near you" with [Add to existing]
  / [No, mine is different] / [Continue]. Author choosing "Add to
  existing" creates the post pre-merged into the canonical.
- `/[locale]/problems/[slug]` — detail. Server Component. Reads `posts` +
  `problem_details` + `post_i18n` + `post_media`. Renders share button
  (records to `post_share_events`), upvote/downvote/save buttons (writes
  `post_reactions`), JSON-LD `CreativeWork`, OG image.

### Type-prefix routing rule

If user hits `/problems/[slug]` but row's `type='story'`, 301 to
`/stories/[slug]`. Done in route handler.

### Open Graph (universal)

`apps/web/app/[locale]/[type]/[slug]/opengraph-image.tsx` — one component
serving all types. Reads first `post_media` image, overlays title +
locality + type badge. Cached.

### Share button

Client component → opens native share sheet → records event to
`post_share_events` via server action regardless of channel chosen.
Channel inferred where possible.

## Editorial seed

`packages/db/src/seed/editorial-problems.ts` — 25 real problems sourced
from news / field reports, owned by `editorial@sevapremi.in` profile.
Each `is_editorial=true`, attribution in body, mixed across the 11
pilot localities, mixed source_lang (en + hi minimum, ta/bn/as where
locality matches).

Idempotent: upsert on `slug`. Runs against:

- SevaPremi-Test: every `pnpm db:seed`.
- SevaPremi-Live: one-time `pnpm db:seed:live` script, gated by env
  flag `SEED_LIVE=1`. Recorded in a `seed_runs` row so it never runs
  twice.

UI badge: "Editorial seed — claim this problem to take ownership."
Authed user → "Adopt" button → server action:

- transfers `author_id` to adopter,
- clears `is_editorial=false`,
- sets `adopted_from_editorial=true`, `adopted_at=now()`, `adopted_by=<adopter>`,
- snapshots original title/body into `post_revisions` (so the editorial
  version is permanently preserved even if adopter rewrites),
- logs to `ai_interactions` for audit.

Detail page persists an "Adopted from editorial" badge (driven by
`adopted_from_editorial`) and a "View original" link → modal showing the
editorial-era revision from `post_revisions`. **Adopters cannot delete
the original revision** — DB-level deny on `post_revisions` DELETE for
non-super_admin.

## SEO checklist

- [ ] Canonical on index + detail per locale.
- [ ] hreflang for all configured locales on every public route.
- [ ] JSON-LD `ItemList` on index, `CreativeWork` on detail.
- [ ] Sitemap generator includes all public posts, regenerated on revalidate.
- [ ] OG image renders for every post.
- [ ] LCP < 2.5s on India 4G profile (no blocking JS on index; images
      lazy with `next/image`).

## Tiers + rate limits

### User tiers (derived, not stored as a column)

| Tier            | Definition                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `anon`          | No session.                                                                                                            |
| `member_free`   | Verified email/phone. Default after signup.                                                                            |
| `member_paid`   | Active membership row in `wallets` (paid current period).                                                              |
| `trusted`       | `member_free`+ with reputation ≥ 500, account ≥ 30 days old, zero upheld flags in last 90 days. Auto-promoted nightly. |
| `moderator`     | Has any non-revoked row in `moderator_roles` with `role='moderator'`.                                                  |
| `content_admin` | role='content_admin'.                                                                                                  |
| `super_admin`   | role='super_admin'.                                                                                                    |

Resolved by SQL function `get_user_tier(user_id)`, cached in JWT claim
for 5 min so most requests skip the lookup. Recomputed on session refresh.

### Reputation score (P1 — no decay)

```
reputation = (net_upvotes * 1)
           + (saves * 2)
           + (shares * 3)
           - (upheld_flags * 50)
```

All-time, no decay, computed by nightly job to `profiles.reputation int`.
Decay (12-month half-life) deferred to P3 — only adopted if leaderboards
stagnate with inactive users.

**"Upheld flag"** = a `post_flags` row resolved as `status='upheld'` by
a moderator (i.e., the report was valid). Dismissed flags do not penalize.

### Rate limit matrix (seeded into `rate_limit_policies`)

| action       | anon          | free     | paid      | trusted   | mod+      |
| ------------ | ------------- | -------- | --------- | --------- | --------- |
| create_post  | —             | 3/day    | 10/day    | 30/day    | unlimited |
| comment (P2) | —             | 20/day   | 100/day   | 500/day   | unlimited |
| flag         | 3/day per IP  | 10/day   | 30/day    | 100/day   | unlimited |
| share_record | 50/day per IP | 200/day  | 500/day   | 2000/day  | unlimited |
| upload_bytes | —             | 10MB/day | 100MB/day | 500MB/day | unlimited |

All numbers tunable at runtime via `/[locale]/admin/rate-limits` UI
(super_admin + rate_limit_admin).

### Tiered content view limits (funnel)

| Tier         | Full posts visible per session | Behavior on cap                                                               |
| ------------ | ------------------------------ | ----------------------------------------------------------------------------- |
| anon         | 10                             | Soft signup wall ("Sign up to see more"). Subsequent posts show preview only. |
| member_free  | unlimited                      | Occasional in-feed prompts to upgrade to paid for ad-free + early access.     |
| member_paid+ | unlimited                      | Ad-free, early access to featured strip.                                      |

Enforced server-side from session + view counter; bypass impossible from
client.

### Rate limit enforcement (Supabase-only, no Redis)

- **Pattern A — derived counts** (authed actions): query existing source
  table for the window, compare to `rate_limit_policies` value. Used for
  create_post, comment, flag-by-user, share-by-user, upload_bytes.
- **Pattern B — counter table** (anonymous actions): upsert + increment
  into `rate_limit_counters`. Used for anon flag and anon share_record.
- Both patterns wrapped in a single `enforce_rate_limit(action)` helper
  in `packages/db`. Server actions call it before the protected operation.

Migration to Upstash Redis only when p95 of rate-limit checks exceeds
10ms or DAU > 20K. Not a P1 concern.

## Personalization

- `user_interests` recomputed nightly (no per-event log in P1).
- Ranking signal: when `opted_out = false`, list page applies a soft
  re-rank boost for posts matching `top_categories` / `top_tags` /
  `top_localities` / `preferred_langs`. Boost is additive on top of the
  selected sort, never overrides newest-first when user picks "newest".
- View counter: `posts.view_count` incremented server-side on detail
  render, throttled to **1 increment per (user_id OR ip_hash, post_id, day)**
  via a small dedup table or Postgres `on conflict do nothing`. Bots/crawlers
  excluded by user-agent check.
- `/[locale]/settings/personalization` — server component. Shows: "Here's
  what we infer about your interests." Lists top categories/tags/localities/
  languages. Edit (manual override), Reset (clear and start over),
  Opt out (sets `opted_out=true`, falls back to pure-recency ranking).
  DPDP requirement: this page is linked from the cookie consent banner
  and from the user settings menu.

## Cookie consent (DPDP Act compliance)

- Banner on first visit (any locale). Three buttons: **Accept all**,
  **Essential only**, **Customize**.
- Categories: **essential** (auth session — always on), **personalization**
  (interest tracking + view counter linked to user), **attribution**
  (10-day share-attribution cookie).
- Choice persisted in `consent` cookie + (if authed) `profiles.consent_jsonb`.
- No personalization or attribution data collected until consent given.
- Withdrawable from `/[locale]/settings/privacy`.

## Filters (index page)

User-facing filter controls (URL-synced query params, all combinable):

- **Locality** — multi-select from `localities`; "near me" uses geolocation + lat/lng radius.
- **Category** — multi-select from `PROBLEM_CATEGORIES`.
- **Severity** — range slider 1–5.
- **Status** — open / in_progress / resolved (default: open + in_progress).
- **Tags** — multi-select chips from `TAG_VOCABULARY` + free-form.
- **Language** — `source_lang` multi-select.
- **Has media** — toggle (only posts with photo/video).
- **Date** — last 24h / 7d / 30d / all.
- **Author** — text search; "editorial only" toggle.
- **My activity** — saved / upvoted / commented / authored (authed users).
- **Sort** — newest / most_upvoted / most_shared / trending (engagement velocity) / nearest.
- **Featured** — surfaced as a separate strip above the list, never mixed into sort.

All filters server-side; URL is the source of truth so filter states are
shareable and SEO-friendly (canonical strips filter params for the
canonical URL; filtered views are `noindex,follow`).

## Search (P1 implementation)

- Postgres `tsvector` generated column on `post_i18n`, GIN indexed.
- GIN index on `posts.tags`.
- Server action: query in user's current locale, fall back to source_lang.
- Synonym map JSON in `packages/validators/src/search-synonyms.ts`
  (garbage↔waste↔kachra↔कचरा), expanded before query.

## Moderation UI (this PR)

- `/[locale]/admin/moderation` — queue of `post_flags.status='open'`
  scoped to the moderator's permissions. Actions: hide, remove, dismiss,
  warn author, feature.
- `/[locale]/admin/moderators` — super_admin only. Grant/revoke roles
  with scope picker.
- Inline "Flag" button on every post detail page → modal with reason +
  optional note. Authed and anonymous (rate-limited).
- `moderation_status` badges on posts: hidden posts show only to
  author + scoped moderators; removed posts show a tombstone with audit
  link for moderators.

## Out of scope (deferred, no code this PR)

- `post_comments` table → P2.
- `problem_relations` graph edges → P2.
- `post_embeddings` (pgvector table) → P3 (extension enabled now).
- Bhashini voice transcription wire-up → P2 (column ready).
- `circles` / `projects` and FKs from posts → their own phases (P4).
- Real `tags` table (replacing text[]) → only if vocabulary explodes.
- Hierarchical `categories` table → P3.
- Admin location hierarchy (states/districts) → P5.
- **Challenges + leaderboards + badges** (fastest-to-100-likes, escalating bars) → P3.
  P1 collects all the raw data needed (reactions, shares, share attributions, view counts).
- **Virtual gifts** (badges, "thank you" stickers, public kudos counter) → P3.
  Monetary tipping is **out indefinitely** — would violate non-custody hard rule.
  Revisit only after legal/tax review and a separate phase plan.
- **Reputation decay** (12-month half-life) → P3 if needed.
- **Per-event view log** (`post_view_events`) → P3 if ML needs it; aggregated profile only in P1.
- **Appeal workflow UI** for removed content → P2 (audit log lands P1, appeal UI later).
- **AI pre-checks** (Haiku 4.5 spam/abuse classifier before publish) → P2.
- **Stakeholders + accountability** (gov/NGO/community/volunteer mapping
  per post, response tracking, claim flow, notification routing) →
  **P1.5** (its own focused PR, ~1 week after P1 ships, while we collect
  real user feedback). Sourcing the seed of 50–100 verified
  stakeholders across the 11 pilot localities is non-engineering work
  that should not block P1.
  Expert-recommended role vocabulary for `post_stakeholders.role`:
  **`responsible` | `contributor` | `affected` | `supporter`**
  (replaces my earlier `responsible/partner/executor/observer` draft).
- **AI-source duplicate suggestions** (embeddings-based) → P3.
  Heuristic-source (`pg_trgm`) is in P1.
- **Ask / Need layer** (`post_asks` — volunteers / funds / expertise /
  materials with quantity + status) → **P2**. Activation engine that
  turns problems into actionable requests.
- **Impact / Outcome updates** (`impact_updates` — progress / milestone /
  resolved with proof media + verification) → **P3**. Turns SevaPremi
  from a discussion platform into one that demonstrably moves the needle.
- **Reputation system v2** (locality-relevance weighting, unique-contributor
  weighting, daily gain caps) → **P3**. P1 ships the simple all-time
  formula; v2 hardens it against gaming.
- **Flag time decay** (older flags lose weight) → **P3**. P1 uses 24h
  rolling window which is decay-equivalent; v2 adds longer-tail
  smoothing.

## Moderation UI additions

- `/[locale]/admin/rate-limits` — super_admin + limits_admin only.
  Edit `rate_limit_policies` rows inline. Changes live in ≤ 60s.
- `/[locale]/admin/thresholds` — super_admin + limits_admin. Edit
  `system_thresholds` per (key, locality, category). Sensitive-category
  guardrail enforced — UI blocks attempts to relax beyond global floor.
- `/[locale]/admin/tag-registry` — content_admin + super_admin. Queue of
  `tag_registry.status='suggested'` with usage counts. Approve / merge
  into existing as alias / deprecate (with `replaces_with`).
- `/[locale]/admin/duplicates` — moderators see open
  `post_duplicate_suggestions` scoped to their permissions.
  Accept (merges) / Reject / Defer.
- Post detail page (moderator view): "View edit history" button → modal
  reading `post_revisions` for that post.
- Geo-block toggle on moderator post panel: select states from a
  multi-select; writes `posts.geo_blocked_in`.

## PR body sections (mandatory)

- **RLS:** all 24 negative tests, all green.
- **Storage:** bucket policies + EXIF stripping verified.
- **Migration:** `20260424000003_posts_and_problems.sql` applied to Test + Live.
- **Seed:** editorial seed run output for both environments + `seed_runs` row.
- **Screenshots:** index (list view, card view, expanded card), `/new` form,
  detail page with share/react buttons, OG image preview, moderation queue,
  cookie consent banner, personalization settings page.
- **Lighthouse:** mobile India 4G profile screenshot, LCP value.
- **Why bigger than one table:** rationale paragraph.
- **DPDP:** consent banner + personalization opt-out + data export plan.

## Migration filename

`supabase/migrations/20260424000003_posts_and_problems.sql`
