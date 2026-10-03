# SevaPremi v2 — data-entry flows

> **Status:** DRAFT — companion to the v2 freeze blueprint. · **Date:** 21 May 2026
>
> For every major form / data-entry flow: what the user sees, a realistic
> payload, the tables + columns written, the derived rows / counters / audit
> / storage / AI-queue involved, and the PII/redaction rules. Grounded in
> [tables](tables.md), [rls-matrix](rls-matrix.md), [storage-r2-map](storage-r2-map.md),
> [migration-map](migration-map.md), and the live migrations. **No SQL here.**

## How to read this (global mechanics that apply to every flow)

- **The actor is implicit.** Every payload below is what the **server action
  / Route Handler receives** after Zod validation (`packages/validators`).
  The signed-in user's `auth.uid()` becomes `author_id` / `profile_id` /
  `user_id` server-side — it is **never** in the client payload. Writes are
  Server Actions; public reads are Route Handlers (which never write).
- **RLS is the gate.** Each write only succeeds if the row passes the table's
  RLS policy ([rls-matrix](rls-matrix.md)). The relevant policy is noted per flow.
- **Storage is a two-step.** The client requests a signed upload URL, uploads
  the file to a bucket under an owner/entity-scoped key, then the form sends
  the **`(bucket, key)` reference**. The server records the triple
  `(<name>_bucket, <name>_key, <name>_visibility)` — never a URL. Images are
  EXIF-stripped server-side before commit; a11y constraints (alt-text /
  captions / transcript) are enforced by both Zod and a DB CHECK. For new
  content, the parent row is created first so the media key uses its real id
  (or a client draft id, rebound on publish).
- **AI never writes domain tables.** Anything an agent produces (category
  suggestions, dedup hints, moderation flags, drafts) lands in
  **`ai_suggestions`** and requires a human accept via `editorial_inbox`.
  The agent identity has no INSERT on `content`, `endorsements`, etc.
- **Counters are denormalised.** `reactions` / `share_events` /
  `comments` / `flags` inserts fire triggers that bump the integer counters
  on the parent (`content.like_count`, `comment_count`, …). Lists read the
  integer, never `COUNT(*)`.
- **`audit_log` is derived, append-only.** Trust-relevant changes (stage
  moves, endorsement grant/revoke, badge grant, AI accept/reject, donation
  referral, role change) are written by SECURITY-DEFINER triggers/service —
  not by the user form. `ai_interactions` logs every LLM call; PostHog (not
  the DB) logs page views/clicks. Never double-logged.
- **PII** is column-level: raw PII is owner+editorial only; editorial reads
  that don't need raw PII use `_safe` (`security_invoker`) views;
  `aadhaar_*`/`pan_*`/`bank_*` are pgsodium-encrypted; precise geo is
  coarsened for public reads; no raw PII in generic `jsonb`/transcript
  surfaces (see the [PII surface register](rls-matrix.md)).
- **Create-now vs `[fwd]`.** A few flows reference tables that are **modelled
  now but created additively when their feature ships** (per
  [migration-map](migration-map.md) Part 3); these are marked `[fwd]` inline.
  Near-term, the noted fallback applies (e.g. consent lives in
  `profiles.consent_jsonb` until the `consent_receipts` ledger ships).
- **Buckets:** `public-media` (CDN), `user-uploads` (public-read, RLS-write),
  `documents` (private, signed URL), `private-evidence` (private, PII),
  `ai-artifacts` (private). Keys: `avatar/{uid}/…`, `{entity_type}/{entity_id}/…`,
  `saathi/{uid}/…`, `cert/{kind}/{id}/…`.

---

## 1 · Sign up / profile onboarding / persona picker

### Form fields

| Field label                | Example value                         | Validation / notes                                           |
| -------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| Phone or email + OTP       | `+9198…`                              | Supabase Auth (MSG91 OTP / magic link); creates `auth.users` |
| Display name               | `Asha R.`                             | 1–120 chars                                                  |
| Username                   | `asha-r`                              | citext, unique                                               |
| "I am a…" (persona picker) | `["concerned_citizen","activist"]`    | multi-select, ≥1 required                                    |
| Primary locality           | `loc_uuid` (McLeodganj)               | from the locality picker                                     |
| Avatar (optional)          | uploaded file → `avatar/{uid}/x.webp` | image; EXIF-stripped                                         |
| Consent toggles            | personalization ✓, attribution ✗      | DPDP three-tier                                              |

### Sample payload

```json
{
  "display_name": "Asha R.",
  "username": "asha-r",
  "personas": ["concerned_citizen", "activist"],
  "primary_locality_id": "0c1f…loc",
  "avatar": { "bucket": "public-media", "key": "avatar/<uid>/a1.webp" },
  "locale": "en",
  "consent": { "personalization": true, "attribution": false }
}
```

### Tables & columns written

- **`profiles`** (the row already exists from the `handle_new_user` auth
  trigger): UPDATE `display_name`, `username`, `personas[]`,
  `primary_locality_id`, `avatar_*` (triple), `locale`, `tour_completed_at`.
- **`user_preferences`** INSERT: `notify_*`, `locale`, `theme`, `privacy_*`.
- **`consent_receipts`** INSERT (one per consent purpose granted):
  `purpose='dpdp_personalization'`, `consented_at`. **`[fwd]`** — near-term,
  consent is captured in **`profiles.consent_jsonb`** (exists today);
  `consent_receipts` is the fuller ledger created when the DPDP consent UI
  ships, and supersedes the jsonb mirror.

### Derived / counters / audit / storage / RLS / AI

- **Storage:** avatar object in `public-media` under `avatar/{uid}/`.
- **RLS:** `profiles` write = owner (`auth.uid() = id`); `user_preferences`
  / `consent_receipts` = owner.
- **AI:** none. **Audit:** none (not trust-relevant).
- If `is_under_18`, `identity_suppressed=true` and a `guardian_id` +
  `consent_receipts(purpose='pocso_youth')` are required before any public
  content.

### PII / storage / redaction

- Contact PII (phone/email) lives in `auth.users`, not `profiles`. `bio` is
  UGC. Minor profiles hide name/avatar in public views via
  `identity_suppressed`.

---

## 2 · Report a Problem

### Form fields

| Field label       | Example value                         | Validation / notes                     |
| ----------------- | ------------------------------------- | -------------------------------------- |
| Title             | `Garbage dump beside the school gate` | 8–200                                  |
| Description       | `Overflowing for 3 weeks…`            | markdown                               |
| Category          | `sanitation`                          | FK → `categories`                      |
| Locality          | `loc_ward12`                          | from picker; sets visibility bounds    |
| Severity          | `4`                                   | 1–5                                    |
| Pincode / lat-lng | `176219` / 32.24,76.32                | optional; precise geo                  |
| Tags              | `["waste","school-safety"]`           | resolved through `tags`                |
| Photo(s)          | file → `content/{id}/p1.webp`         | alt-text required                      |
| Voice (optional)  | audio blob                            | `source_modality='voice'` → transcript |

### Sample payload

```json
{
  "type": "problem",
  "title": "Garbage dump beside the school gate",
  "body_md": "Overflowing for 3 weeks; kids walk past it daily.",
  "locale": "en",
  "category_slug": "sanitation",
  "locality_id": "…ward12",
  "severity": 4,
  "pincode": "176219",
  "lat": 32.2426,
  "lng": 76.322,
  "tags": ["waste", "school-safety"],
  "media": [
    { "bucket": "user-uploads", "key": "content/<new>/p1.webp", "alt_text": "Garbage pile at gate" }
  ],
  "source_modality": "text"
}
```

### Tables & columns written

- **`content`** INSERT: `type='problem'`, `slug` (generated), `author_id`,
  `locality_id`, `category_id`, `source_lang`, `source_modality`,
  `visibility='public'`, `moderation_state='visible'`, `current_stage='reported'`,
  `stage_entered_at`.
- **`content_i18n`** INSERT: `(content_id, 'en')`, `title`, `body_md`,
  `summary_md`, `search_tsv` (generated), `source='human'`.
- **`problem_details`** INSERT: `severity`, `status='reported'`, `pincode`,
  `lat`, `lng`.
- **`media`** INSERT per photo: `entity_type='content'`, `entity_id`,
  `kind='image'`, file triple, `alt_text`, `position`.
- **`entity_tags`** INSERT per tag (`entity_type='content'`, `tag_id`), after
  resolving/aliasing through `tags`; unknown tags upsert as `status='suggested'`.

### Derived / counters / audit / storage / RLS / AI

- **Derived:** `content.tags_cache[]` trigger-synced from `entity_tags`;
  `content_duplicate_suggestions` rows from `find_similar_posts` (pg_trgm) →
  surfaced as "similar problems near you" before publish.
- **Storage:** photos in `user-uploads` under `content/{id}/`; voice audio in
  `private-evidence`/`ai-artifacts`, transcript on `media.transcript`.
- **RLS:** `content` insert = authenticated author; tier rate-limit
  (`rate_limit_policies` `create_post`).
- **AI:** the Problem-intake agent proposes category/tags/scheme links →
  **`ai_suggestions`** (`kind='inferred_problem'`); editorial accepts. Voice
  → ASR → structured draft also lands in `ai_suggestions`, never direct.
- **Audit:** `stage_transitions` is NOT written on create (creation sets the
  initial stage); the first move (`reported→acknowledged`) appends a row +
  `audit_log`.

### PII / storage / redaction

- `lat/lng/pincode` are precise geo → public reads coarsen to locality
  centroid; exact point is owner/editorial. Editorial seed problems use the
  `editorial@sevapremi.com` account with `is_editorial=true` + the
  "claim/adopt" hook (`adopted_*`).

---

## 3 · Add an Idea to a Problem

### Form fields

| Field label    | Example value                                   | Validation / notes       |
| -------------- | ----------------------------------------------- | ------------------------ |
| Idea summary   | `Ask the ward office for a bin + weekly pickup` | 10–4000                  |
| Parent problem | `content_problem_uuid`                          | must be a public problem |

### Sample payload

```json
{
  "type": "idea",
  "parent_problem_id": "…problem",
  "summary_md": "Ask the ward office for a bin + weekly pickup.",
  "locale": "en"
}
```

### Tables & columns written

- **`content`** INSERT `type='idea'` (+ `content_i18n` if it carries a title/body).
- **`idea_details`** INSERT: `parent_problem_id` (trigger enforces the parent
  is `type='problem'` and public), `summary_md`.

### Derived / counters / audit / storage / RLS / AI

- **Derived:** optional `entity_relations` edge (`idea → addresses → problem`).
- **RLS:** author insert; parent must be public/visible.
- **AI:** spam/toxicity classify → `ai_suggestions` (`kind='moderation_flag'`).
- **Audit:** none unless promoted.

### PII / storage / redaction

- None beyond standard UGC moderation.

---

## 4 · Submit a Solution Template

### Form fields

| Field label                            | Example value                           | Validation / notes              |
| -------------------------------------- | --------------------------------------- | ------------------------------- |
| Title                                  | `Ward Waste-Cleanup Drive`              | 8–200                           |
| Methodology                            | `Step 1… Step 2…`                       | 50–20000 markdown               |
| Materials                              | `["gloves","bags","truck"]`             | shopping list (array, not tags) |
| Est. duration / cost / volunteers      | `14d` / `₹15k–25k` / `12`               | numeric ranges                  |
| Applicable categories / locality types | `["sanitation"]` / `["ward","village"]` | → `entity_tags`                 |
| Inspired by (optional)                 | `content_inspiration_uuid`              | FK                              |

### Sample payload

```json
{
  "type": "solution_template",
  "title": "Ward Waste-Cleanup Drive",
  "methodology_md": "1. Map hotspots… 2. Rally volunteers…",
  "materials_required": ["gloves", "bags", "truck"],
  "estimated_duration_days": 14,
  "estimated_cost_inr_min": 15000,
  "estimated_cost_inr_max": 25000,
  "estimated_volunteers_min": 12,
  "applicable_categories": ["sanitation"],
  "applicable_locality_types": ["ward", "village"],
  "inspired_by_content_id": null
}
```

### Tables & columns written

- **`content`** INSERT `type='solution_template'` + **`content_i18n`**.
- **`solution_details`** INSERT: `methodology_md`, `materials_required[]`,
  `estimated_*`, `workflow_state='draft'` → on submit `'in_review'`
  (`submitted_for_review_at` set by trigger), `beneficiary_validation_status='pending'`,
  `inspired_by_content_id`.
- **`entity_tags`** for `applicable_categories` / `applicable_locality_types`
  (`category='sector'` / `'locality_type'`).

### Derived / counters / audit / storage / RLS / AI

- **AI:** AI screens for spam/safety → `ai_suggestions` (`kind='template_screen'`).
  Only after screen + a **verifier** (`is_verifier_for_category`) or editorial
  approves does `workflow_state→'active'` (publish). The DAG executor tables
  (`solution_template_steps`/`_edges`) are forward — created when the agentic
  template runner ships.
- **RLS:** author may insert at `draft`; the `draft→active` jump is blocked —
  must pass `in_review`; only verifier-for-category/editorial flips to active.
- **Audit:** `solution_details` verification change → `audit_log`.

### PII / storage / redaction

- None (no PII); methodology is public on publish.

---

## 5 · Submit an Inspiration

### Form fields

| Field label                            | Example value                   | Validation / notes     |
| -------------------------------------- | ------------------------------- | ---------------------- |
| Source URL                             | `https://youtube.com/watch?v=…` | platform auto-detected |
| Commentary                             | `How Indore hit zero-landfill`  | markdown               |
| Applicable categories / locality types | `["sanitation"]`                | → `entity_tags`        |

### Sample payload

```json
{
  "type": "inspiration",
  "source_url": "https://youtube.com/watch?v=abc",
  "title": "How Indore reached zero-landfill",
  "body_md": "Worth replicating in hill towns.",
  "applicable_categories": ["sanitation"]
}
```

### Tables & columns written

- **`content`** `type='inspiration'` + **`content_i18n`**.
- **`inspiration_details`**: `source_url`, `source_platform` (detected),
  `source_creator_handle`, `source_language`, `source_thumbnail` (triple),
  `workflow_state='in_review'`.
- **`entity_tags`** for applicable categories/locality types.

### Derived / counters / audit / storage / RLS / AI

- **Storage:** `source_thumbnail` fetched + stored in `public-media`.
- **AI:** screen for spam/genuineness → `ai_suggestions`; editorial/verifier
  flips `workflow_state→'active'`.
- **RLS:** author insert (draft/in_review); editorial/verifier publish.

### PII / storage / redaction

- External URL only; no PII.

---

## 6 · Upload media to content

### Form fields

| Field label           | Example value           | Validation / notes                 |
| --------------------- | ----------------------- | ---------------------------------- |
| File                  | `before.webp`           | image/video/audio, MIME+size gated |
| Alt text              | `Pile of waste at gate` | **required for images**            |
| Captions / transcript | WebVTT / text           | **required for video/audio**       |

### Sample payload

```json
{
  "entity_type": "content",
  "entity_id": "…problem",
  "kind": "image",
  "file": { "bucket": "user-uploads", "key": "content/<id>/before.webp" },
  "alt_text": "Pile of waste at the school gate",
  "width": 1280,
  "height": 960,
  "position": 0
}
```

### Tables & columns written

- **`media`** INSERT: `entity_type`, `entity_id`, `kind`, file triple,
  `alt_text`, `captions_*` (triple) / `transcript`, `width`, `height`,
  `duration_s`, `position`, `created_by`.

### Derived / counters / audit / storage / RLS / AI

- **Storage:** client→signed URL→bucket, then server records the triple;
  EXIF-stripped via `sharp` before commit. Public entity → `public-media` /
  `user-uploads`; private/PII parent → `private-evidence`.
- **DB CHECK + Zod:** image⇒`alt_text`; video⇒captions|transcript;
  audio⇒transcript. **Immutable** after insert (no UPDATE policy).
- **RLS:** insert by the parent's author; read mirrors parent visibility via
  `auth_can_see('content', entity_id)`.

### PII / storage / redaction

- `transcript` is PII-classified (may contain spoken PII) — private when the
  parent is private; covered by the PII surface register.

---

## 7 · React / verify / save / share

### Form fields

| Field label   | Example value                           | Validation / notes               |
| ------------- | --------------------------------------- | -------------------------------- |
| Reaction kind | `like` \| `verify` \| `save` \| `share` | one tap each; multi-kind allowed |

### Sample payload

```json
{ "entity_type": "content", "entity_id": "…problem", "kind": "verify" }
```

### Tables & columns written

- **`reactions`** INSERT (composite PK `(entity_type, entity_id, user_id, kind)`)
  — re-tapping the same kind DELETEs (toggle).
- **`share_events`** (for `share`) INSERT: `entity_type`, `entity_id`,
  `channel`, `user_id` (nullable for anon), `ip_hash`. A `ref_code` is minted;
  a signup within 10 days writes **`share_attributions`**.

### Derived / counters / audit / storage / RLS / AI

- **Counters:** triggers bump `content.like_count` / `verify_count` /
  `save_count` / `share_count`. No `audit_log` (lightweight signal).
- **RLS:** `reactions` public-read, owner write; `share_events` anon+auth
  insert; `share_attributions` service-only.

### PII / storage / redaction

- `share_events.ip_hash` is hashed, not raw IP. Reactions are public counts;
  there is **no downvote/disgust** kind (policy).

---

## 8 · Flag content privately

### Form fields

| Field label     | Example value            | Validation / notes |
| --------------- | ------------------------ | ------------------ |
| Reason          | `misinformation`         | enum               |
| Note (optional) | `The photo is from 2019` | ≤500               |

### Sample payload

```json
{
  "entity_type": "content",
  "entity_id": "…problem",
  "reason": "misinformation",
  "note": "Photo is from 2019"
}
```

### Tables & columns written

- **`flags`** INSERT: `entity_type`, `entity_id`, `reporter_id` (nullable=anon),
  `reason`, `note`, `status='open'`. (A flag is the **fast per-content
  signal**; a ticketed complaint / conduct grievance with a reply thread + SLA
  is **flow 27** → `support_tickets`.)

### Derived / counters / audit / storage / RLS / AI

- **Derived:** trigger computes a **weighted** flag sum via `flag_weight()`
  (anon=1 … trusted=5 … moderator=immediate) vs `system_thresholds`; crossing
  the threshold auto-flips `content.moderation_state='under_review'` and bumps
  `flag_count`. Sensitive categories can only tighten, never relax.
- **RLS:** reporter/moderator read only — **flags are never public**; anon+auth
  insert; moderator resolves (`status`).
- **AI:** none here (toxicity classify happens on the content itself).

### PII / storage / redaction

- A flag is private by design (anti-suppression + protects reporter). Anon
  flags carry no identity.

---

## 9 · Add a comment

### Form fields

| Field label         | Example value                     | Validation / notes |
| ------------------- | --------------------------------- | ------------------ |
| Body                | `The ward officer is Mr. Sharma…` | markdown           |
| Reply-to (optional) | `comment_uuid`                    | **one level only** |

### Sample payload

```json
{
  "commentable_type": "content",
  "commentable_id": "…problem",
  "body_md": "The ward officer is Mr. Sharma; I'll call.",
  "parent_comment_id": null
}
```

### Tables & columns written

- **`comments`** INSERT: `commentable_type`, `commentable_id`, `author_id`,
  `body_md`, `parent_comment_id` (a trigger forbids reply-to-a-reply),
  `moderation_state='visible'`.

### Derived / counters / audit / storage / RLS / AI

- **Counters:** trigger bumps `content.comment_count`.
- **Rate limit:** 1 / 30s / user / entity (validator + `rate_limit_*`).
- **AI:** toxic/spam classify → `ai_suggestions` (`kind='moderation_flag'`);
  editorial reviews — never auto-hidden by AI.
- **RLS:** authenticated insert; author may edit within 15 min; editorial
  moderate. Soft-delete via `moderation_state`.

### PII / storage / redaction

- `comments.body_md` is in the PII surface register (free text) — redaction
  lint on display; no structured PII storage.

---

## 10 · Create an Action Circle (Mission Circle)

### Form fields

| Field label              | Example value                | Validation / notes  |
| ------------------------ | ---------------------------- | ------------------- |
| Name                     | `Clean Ward 12 Garbage Zone` | 3–120               |
| Description              | `90-day drive…`              | markdown            |
| Anchor Solution Template | `content_solution_uuid`      | optional (nullable) |
| Anchored problem(s)      | `["content_problem_uuid"]`   | M:N                 |
| Locality / layer         | `loc_ward12` / `locality`    | scope               |
| Visibility               | `public` \| `invited`        |                     |

### Sample payload

```json
{
  "name": "Clean Ward 12 Garbage Zone",
  "description_md": "A 90-day cleanup + bin-install drive.",
  "anchor_solution_id": "…solution",
  "problem_ids": ["…problem"],
  "locality_id": "…ward12",
  "layer": "locality",
  "visibility": "public"
}
```

### Tables & columns written

- **`action_circles`** INSERT: `slug`, `name`, `description_md`,
  `anchor_solution_id`, `locality_id`, `layer`, `status='recruiting'`,
  `current_stage`, `stage_entered_at`, `visibility`, `is_open`,
  `changeleader_count=1`.
- **`action_circle_members`** INSERT: creator as `role='leader'`.
- **`action_circle_problems`** INSERT per anchored problem.

### Derived / counters / audit / storage / RLS / AI

- **Derived:** `stage_transitions` (`null→forming/recruiting`) + `audit_log`
  (circle created). A trigger enforces **≤3 `leader` rows** (`changeleader_count`).
- **Storage:** optional `cover` in `public-media` under `circle/{id}/`.
- **RLS:** authenticated create (becomes leader); subsequent writes by member
  role / editorial.

### PII / storage / redaction

- None (circle metadata is public for public circles).

---

## 11 · Join an Action Circle

### Form fields

| Field label | Example value                            | Validation / notes           |
| ----------- | ---------------------------------------- | ---------------------------- |
| Role        | `volunteer` \| `contributor` \| `funder` | `leader` only by invite (≤3) |

### Sample payload

```json
{ "circle_id": "…circle", "role": "volunteer" }
```

### Tables & columns written

- **`action_circle_members`** INSERT: `(circle_id, profile_id)`, `role`,
  `joined_at`. (Co-lead acceptance comes through **`invites`**
  `scope='action_circle'` → on accept inserts a `leader` row, ≤3 enforced.)

### Derived / counters / audit / storage / RLS / AI

- **Counters:** member count on the circle.
- **RLS:** self-join for open roles; `leader` requires a matching `invites`
  row. **Audit:** member join may emit `audit_log` if it's a `leader`.

### PII / storage / redaction

- None.

---

## 12 · Add subproject / milestone / task / obstacle

### Form fields (subproject example)

| Field label | Example value            | Validation / notes      |
| ----------- | ------------------------ | ----------------------- |
| Kind        | `funding`                | closed enum (7 + other) |
| Name / goal | `Raise ₹25k for a truck` |                         |
| Lead        | `profile_uuid`           |                         |

### Sample payload

```json
{
  "circle_id": "…circle",
  "subproject": {
    "kind": "funding",
    "name": "Raise ₹25k for a truck",
    "goal_md": "…",
    "lead_profile_id": "…p",
    "budget_paise": 2500000
  },
  "milestone": { "title": "Truck booked", "target_date": "2026-06-15" },
  "task": {
    "title": "Call 3 vendors",
    "kind": "vendor_hire",
    "assignee_profile_id": "…p",
    "due_on": "2026-06-01"
  },
  "obstacle": { "category": "funding", "description": "No vendor under ₹25k yet" }
}
```

### Tables & columns written

- **`subprojects`** INSERT (`circle_id`, `kind`, `name`, `goal_md`,
  `lead_profile_id`, `status`, `budget_paise`).
- **`milestones`** INSERT (`circle_id`, `subproject_id`, `title`, `target_date`,
  `status`, `evidence_content_id` when proof is attached).
- **`tasks`** INSERT (`subproject_id`/`milestone_id`, `title`, `kind`,
  `assignee_profile_id`, `status`, `due_on`).
- **`circle_obstacles`** INSERT (`circle_id`, `category`, `description`,
  `reported_by`, `reported_at`).
- Quantified outcomes → **`impact_metrics`** (`entity_type='action_circle'`/
  `'subproject'`, `metric_name`, `value`, `unit`, `sdg_target_id`).

### Derived / counters / audit / storage / RLS / AI

- **Derived:** milestone completion may move `action_circles.current_stage` →
  `stage_transitions` + `audit_log`.
- **RLS:** all mirror the circle (member-role write).

### PII / storage / redaction

- None (operational data).

---

## 13 · Invite a stakeholder / stakeholder response

### Form fields (invite)

| Field label | Example value                    | Validation / notes                              |
| ----------- | -------------------------------- | ----------------------------------------------- |
| Stakeholder | `stakeholder_uuid` (Ward Office) | from directory                                  |
| Relation    | `responsible`                    | `responsible\|contributor\|affected\|supporter` |

### Sample payload (invite)

```json
{ "content_id": "…problem", "stakeholder_id": "…wardoffice", "relation": "responsible" }
```

### Tables & columns written

- **`entity_stakeholders`** INSERT: `(entity_type='content', entity_id, stakeholder_id, relation)`,
  `added_by`, `added_at`.
- **`notifications`** INSERT for the stakeholder's claimed profile (if any):
  `kind='stakeholder_invited'`.
- If contacting an unclaimed org → **`invites`** (`scope='stakeholder'`,
  `target_contact` PII, `token`).

### Stakeholder response

- **`entity_stakeholders`** UPDATE `notified_at` (only mutable column).
- A "respond on behalf of org" is an **`endorsements`** row or a **`comment`**
  by the org rep (whose `auth.uid()` maps to a `stakeholder_members` role).

### Derived / counters / audit / storage / RLS / AI

- **Audit:** stakeholder commitment → `audit_log`.
- **RLS:** `entity_stakeholders` write = content author/editorial; the
  stakeholder rep responds under their own identity.

### PII / storage / redaction

- `stakeholders.contact_email/phone` are PII → `stakeholders_safe` view +
  `redact_*`; the `invites.target_contact` is redacted in logs.

---

## 14 · Add an endorsement (validate / verify_local / amplify / fund_committed)

### Form fields

| Field label        | Example value            | Validation / notes                  |
| ------------------ | ------------------------ | ----------------------------------- |
| Kind               | `validate`               | gated by badge for validate/amplify |
| Evidence           | photo / link             | required for `verify_local`         |
| Comment            | `Infection risk is real` |                                     |
| Geo (verify_local) | 32.24,76.32              | photo + geo-stamp                   |

### Sample payload (verify_local)

```json
{
  "entity_type": "content",
  "entity_id": "…problem",
  "kind": "verify_local",
  "comment": "Confirmed — overflowing today.",
  "evidence": { "bucket": "user-uploads", "key": "endorsement/<new>/proof.webp" },
  "geo_lat": 32.2426,
  "geo_lng": 76.322
}
```

### Tables & columns written

- **`endorsements`** INSERT: `entity_type`, `entity_id`, `user_id`, `kind`,
  `evidence_*` (triple), `comment`, `weight` (**server-computed**, never from
  the client), `formula_version`, `domain_match`, `geo_lat/lng` (verify_local),
  `granted_at`.
- **Revoke** = INSERT a new state with `revoked_at` set — **never DELETE**.
- **On a Mission Circle:** the same row with `entity_type='action_circle'`
  (e.g. an Expert validating a circle's methodology, a Donor `fund_committed`
  to a circle) — identical mechanics.

### Derived / counters / audit / storage / RLS / AI

- **Weight:** computed from the endorser's **`authority_credentials`** in the
  entity's domain × `base[kind]` × `domain_match` (formula behind
  `formula_version`). The Trust Engine re-ranks; nightly `user_trust_metrics`
  recompute.
- **Badge gate (RLS/trigger):** `validate` needs a domain badge;
  `amplify` needs `public_figure`/`media_outlet`/`verified_journalist`.
- **`fund_committed`** is a _pledge signal_ only — the actual money is a
  separate **`donation_referrals`** row (non-custodial; see flow 21).
- **Audit:** every grant/revoke → `audit_log`.

### PII / storage / redaction

- `verify_local` carries **precise geo** → coarsened/jittered for public
  reads, exact point owner/editorial only. Evidence photo: `user-uploads`
  (public) or `private-evidence` if it shows faces.

---

## 15 · Create event / RSVP / attendance

### Form fields (create)

| Field label               | Example value                | Validation / notes            |
| ------------------------- | ---------------------------- | ----------------------------- |
| Title / description       | `Ward 12 cleanup morning`    |                               |
| Locality / venue          | `loc_ward12` / `School gate` | locality required             |
| Start / end               | `2026-06-07T07:00+05:30`     |                               |
| Link to circle (optional) | `action_circle` + id         | polymorphic (both or neither) |
| Visibility / capacity     | `public` / `50`              |                               |

### Sample payload (create + rsvp)

```json
{
  "event": {
    "title": "Ward 12 cleanup morning",
    "description": "Bring gloves.",
    "locality_id": "…ward12",
    "venue": "School gate",
    "starts_at": "2026-06-07T07:00:00+05:30",
    "linked_circle_type": "action_circle",
    "linked_circle_id": "…circle",
    "visibility": "public",
    "capacity": 50
  },
  "rsvp": { "event_id": "…event", "status": "going" }
}
```

### Tables & columns written

- **`events`** INSERT: `slug`, `title`, `description`, `locality_id`, `venue`,
  `meeting_place_id`, `starts_at`, `ends_at`, `host_id`, `cover_*` (triple),
  `linked_circle_type/_id`, `visibility`, `status='scheduled'`, `capacity`.
- **`event_rsvps`** INSERT: `(event_id, profile_id)`,
  `status='going'`, `rsvped_at`.
- **Attendance:** host UPDATE `event_rsvps.attended_at` after the event.

### Derived / counters / audit / storage / RLS / AI

- **Constraint:** `linked_circle_type` + `_id` both set or both null.
- **RLS:** host/editorial create; self RSVP; host marks attendance.
- **Storage:** `cover` in `public-media` under `event/{id}/`.

### PII / storage / redaction

- None (public event metadata). `event_rsvps.attended_at` later feeds
  `seva_hours_ledger` if it's a Saathi/volunteer-credited event.

---

## 16 · Feature request + vote + comment

### Form fields

| Field label         | Example value          | Validation / notes |
| ------------------- | ---------------------- | ------------------ |
| Title / body        | `Add Marathi UI`       | 3–120 / 10–4000    |
| Category / personas | `i18n` / `["citizen"]` |                    |

### Sample payload

```json
{
  "request": {
    "title": "Add Marathi UI",
    "body": "Many Pune users prefer Marathi.",
    "locale": "en",
    "category": "i18n"
  },
  "vote": { "feature_request_id": "…fr" },
  "comment": { "feature_request_id": "…fr", "body": "+1, also Konkani" }
}
```

### Tables & columns written

- **`feature_requests`** INSERT: `title`, `body`, `locale`, `requester_id`,
  `status='new'`, `related_personas[]`.
- **`feature_request_votes`** INSERT `(feature_request_id, user_id)` — one per
  user (composite PK blocks double-vote); trigger bumps `vote_count`.
- **`feature_request_comments`** INSERT: `feature_request_id`, `author_id`, `body`,
  `moderation_state='visible'`.

### Derived / counters / audit / storage / RLS / AI

- **Counters:** `feature_requests.vote_count` (trigger).
- **RLS:** public-read; requester insert; self-vote; editorial sets
  `status`/`owner_user_id`. On `status='shipped'` → **`notifications`** to
  requester + voters.

### PII / storage / redaction

- None.

---

## 17 · Help article editorial edit

### Form fields (editorial admin)

| Field label                  | Example value           | Validation / notes |
| ---------------------------- | ----------------------- | ------------------ |
| Slug / locale                | `mission-circle` / `en` | composite PK       |
| Title / summary / body       | …                       | `summary_md` ≤240  |
| Persona tags / related slugs | `["changeleader"]`      |                    |

### Sample payload

```json
{
  "slug": "mission-circle",
  "locale": "en",
  "title": "Mission Circle",
  "summary_md": "A team formed to execute a verified solution.",
  "body_md": "…",
  "persona_tags": ["changeleader"],
  "related_slugs": ["solution-template"],
  "published_at": "2026-05-21T10:00:00+05:30"
}
```

### Tables & columns written

- **`help_articles`** UPSERT `(slug, locale)`: `title`, `summary_md`,
  `body_md`, `persona_tags[]`, `related_slugs[]`, `video_url`, `published_at`,
  `updated_by`.

### Derived / counters / audit / storage / RLS / AI

- **Derived:** Bhashini **pre-translates at publish** → INSERT
  `(slug, other_locale)` rows with `source='machine'` (the `*_i18n` hybrid).
- **RLS:** editorial/`content_admin` write only; public-read where
  `published_at ≤ now()`. CI lint blocks shipping a `<HelpAnchor slug>` with
  no matching `help_articles` row.

### PII / storage / redaction

- None (editorial content).

---

## 18 · Saathi interest signal (pre-application)

### Form fields

| Field label          | Example value                   | Validation / notes          |
| -------------------- | ------------------------------- | --------------------------- |
| Name / phone / email | `Ravi` / `+9198…` / `ravi@…`    | **PII**                     |
| Locality (free text) | `McLeodganj`                    | text until P2.2 layer lands |
| Why / past work      | …                               | ≤500 each                   |
| 3 confirmations      | charter ✓, apolitical ✓, time ✓ | all must be true            |

### Sample payload

```json
{
  "name": "Ravi",
  "phone": "+9198…",
  "email": "ravi@example.com",
  "locality_text": "McLeodganj",
  "age": 27,
  "languages": ["hi", "en"],
  "why_text": "…",
  "charter_read_confirmed": true,
  "no_political_role_confirmed": true,
  "time_3_to_6_months_confirmed": true,
  "source": "landing_page"
}
```

### Tables & columns written

- **`saathi_interest_signals`** INSERT: name/phone/email/locality*text (**PII**),
  age, languages[], why_text, confirmations, `source`, utm*\*, `user_id`
  (soft-link if logged in).

### Derived / counters / audit / storage / RLS / AI

- **RLS:** **anon insert allowed** (public lead form); read = editorial + self.
- **AI:** none.

### PII / storage / redaction

- Name/phone/email/locality are PII → `redact_*` + a `_safe` view for
  editorial reads that don't need raw contact.

---

## 19 · Saathi application (full)

### Form fields

| Field label                      | Example value              | Validation / notes        |
| -------------------------------- | -------------------------- | ------------------------- |
| Legal name / DOB / phone / email | …                          | **PII**                   |
| Aadhaar last4 + card image       | `1234` + scan              | last4 PII; full encrypted |
| Photo / video-intro URL          | upload / drive link        |                           |
| Proposed duration / hours        | `6 months` / `15/wk`       |                           |
| Skills / why / past work         | …                          |                           |
| 3 confirmations                  | charter / apolitical / 18+ | must be true              |

### Sample payload

```json
{
  "legal_full_name": "Ravi Kumar",
  "date_of_birth": "1998-04-02",
  "phone": "+9198…",
  "email": "ravi@example.com",
  "aadhaar_last4": "1234",
  "aadhaar_card_image": { "bucket": "private-evidence", "key": "saathi/<uid>/aadhaar.webp" },
  "photo": { "bucket": "user-uploads", "key": "saathi/<uid>/photo.webp" },
  "video_intro_url": "https://drive.google.com/…",
  "proposed_duration_months": 6,
  "proposed_hours_per_week": 15,
  "key_skills": ["mobilising", "first-aid"],
  "locality_text": "McLeodganj",
  "charter_read_confirmed": true,
  "no_political_role_confirmed": true,
  "age_18_plus_confirmed": true
}
```

### Tables & columns written

- **`saathi_applications`** INSERT: identity PII, `aadhaar_last4`,
  `aadhaar_full_encrypted` (pgsodium), `aadhaar_card_image_*`/`photo_*`
  (triples), `video_intro_url`, proposed duration/hours, `key_skills[]`,
  confirmations, `status='submitted'`.

### Derived / counters / audit / storage / RLS / AI

- **State machine (SECURITY-DEFINER fns, not raw UPDATE):** `submitted →
under_review → approved → completion_requested → completed` (+
  `rejected/withdrawn/expired`). Approval sets `mentor_user_id`, generates the
  **offer-letter PDF** (`documents` bucket + sha256); completion generates the
  **certificate** → also a **`certificates`** registry row + public
  `/verify/saathi/[cert_id]`.
- **Storage:** aadhaar scan → `private-evidence` (`saathi/{uid}/`); photo →
  `user-uploads`; PDFs → `documents`.
- **RLS:** self + `saathi_admin`/editorial; transitions only via the fns.
- **Audit:** approve/reject/complete → `audit_log`.

### PII / storage / redaction

- Heavy PII: full Aadhaar pgsodium-encrypted; last4 + name/DOB/phone/email
  redacted via `saathi_applications_safe`. Aadhaar image in private bucket,
  signed-URL access for owner + `saathi_admin` only.

---

## 20 · Saathi assignment / Seva hours

### Form fields (assignment — editorial/forum)

| Field label            | Example value                 | Validation / notes            |
| ---------------------- | ----------------------------- | ----------------------------- |
| Saathi                 | `profile_uuid`                |                               |
| Scope layer / locality | `locality` / `loc_mcleodganj` | the Mandate axis              |
| Role (derived)         | `Saathi`                      | from layer (saathi-hierarchy) |
| Term                   | `2026-06-01 … 2028-05-31`     | daterange                     |

### Sample payload

```json
{
  "assignment": {
    "profile_id": "…p",
    "locality_id": "…mcleodganj",
    "scope_layer": "locality",
    "term": "[2026-06-01,2028-05-31)",
    "endorsed_by": "…forum"
  },
  "hours": {
    "profile_id": "…p",
    "kind": "mission",
    "hours_earned": 4,
    "source_entity_type": "action_circle",
    "source_entity_id": "…circle"
  }
}
```

### Tables & columns written

- **`saathi_assignments`** INSERT: `profile_id`, `locality_id`, `scope_layer`,
  `role` (derived label), `custody_kind`, `term`, `endorsed_by`,
  `status='active'`.
- **`seva_hours_ledger`** INSERT: `profile_id`, `kind`, `hours_earned`,
  `source_entity_*`, `verified_by`, `status='pending'→'verified'`.

### Derived / counters / audit / storage / RLS / AI

- **Derived:** the Fellowship **tier (10/30/100/250/500h) is derived** from
  the sum of verified ledger hours — not stored. Crossing 500h may grant a
  `verified_saathi` **`authority_credentials`** badge (editorial).
- **RLS:** assignment = editorial/forum write, public-read (who-leads-where);
  ledger = owner + `saathi_admin`.
- **Audit:** assignment + badge grant → `audit_log`.

### PII / storage / redaction

- None beyond the linked application; assignments are public for transparency.

---

## 21 · Donation referral (non-custodial)

### Form fields

| Field label       | Example value    | Validation / notes                     |
| ----------------- | ---------------- | -------------------------------------- |
| NGO / payee       | `org_uuid`       | the NGO's own payout handle            |
| For (entity)      | problem / circle | optional link                          |
| Amount (optional) | `₹1000`          | often known only when NGO reports back |

### Sample payload

```json
{
  "entity_type": "action_circle",
  "entity_id": "…circle",
  "ngo_id": "…ngo",
  "amount_paise": 100000,
  "currency": "INR",
  "reported_by": "user"
}
```

### Tables & columns written

- **`donation_referrals`** INSERT: `entity_type/_id`, `ngo_id`,
  `donor_profile_id` (nullable=anon), `amount_paise` (nullable until reported),
  `status='initiated'`, `external_ref` (NGO-side payment id),
  `reported_by`, `occurred_at`.

### Derived / counters / audit / storage / RLS / AI

- **Non-custodial:** SevaPremi **never holds the money** — the donor pays the
  NGO directly; this row only _records_ the referral for leaderboards/social
  proof, labelled "reported". Confirmation arrives via NGO/partner webhook →
  **`webhook_events`** (idempotent) → status update by service.
- **RLS:** donor + platform-admin + circle-leader read; **service write only**
  (no direct authenticated insert).
- **Audit:** donation referral → `audit_log`.

### PII / storage / redaction

- No bank/card PII stored (not a payment processor); only an external
  reference id.

---

## 22 · SevaShop order (non-custodial) · [fwd]

### Form fields

| Field label                       | Example value               | Validation / notes           |
| --------------------------------- | --------------------------- | ---------------------------- |
| Listing / SKU                     | `listing_uuid` / `sku_uuid` |                              |
| Quantity                          | `2`                         |                              |
| Shipping address (physical goods) | …                           | **PII — pgsodium-encrypted** |

### Sample payload

```json
{ "listing_id": "…listing", "qty": 2, "shipping_address": "…(encrypted client→server)…" }
```

### Tables & columns written

- **`sevashop_orders`** INSERT: `listing_id`,
  `buyer_id`, `qty`, `total_paise`, `seller_payee_ref`/`payee_ref` (the
  **seller's** payout account), `provider_payment_ref` (Razorpay order/link on
  the **seller's** account), `settlement_status`, `status`.
- **`sevashop_orders.shipping_address_encrypted`** (pgsodium) for physical goods.

### Derived / counters / audit / storage / RLS / AI

- **Non-custodial invariant:** the platform is **never beneficiary/escrow** —
  funds settle directly to the seller/print-partner's provider account; the
  row only _records_ the buyer↔seller transaction (same pattern as
  `donation_referrals`). Payment confirmation via **`webhook_events`**
  (idempotent on `(source,event_id)`) → `settlement_status` updated by service.
- **RLS:** buyer + seller/fulfilment-admin + platform-admin; service write for
  settlement.

### PII / storage / redaction

- `shipping_address_encrypted` is pgsodium PII; no card/bank data stored.

---

## 23 · AI suggestion review / accept / reject

> This is the **only** path by which AI-originated data becomes domain data
> (hard rule 3). The agent wrote the suggestion; a human promotes it.

### Form fields (editorial inbox)

| Field label | Example value                                     | Validation / notes |
| ----------- | ------------------------------------------------- | ------------------ |
| Decision    | `accept` \| `reject` \| `escalate` \| `need_info` |                    |
| Note        | `Good category, fixed the tag`                    |                    |

### Sample payload

```json
{ "ai_suggestion_id": "…sg", "decision": "accept", "decision_note": "Category correct; published." }
```

### Tables & columns written

- **`editorial_inbox`** UPSERT: `ai_suggestion_id`, `assigned_to`, `decision`,
  `decision_note`, `decided_at`.
- A trigger syncs **`ai_suggestions.status`** → `accepted`/`rejected`.
- **On accept**, the editorial user's server action performs the actual domain
  write (e.g. INSERT `content`, set `entity_tags`, or flip
  `solution_details.workflow_state`) **under their own `auth.uid()`** — the
  agent never wrote it.

### Derived / counters / audit / storage / RLS / AI

- **Upstream:** the agent earlier INSERTed **`ai_suggestions`** (service-role
  only; `kind` from the wide-frozen set) and logged the call to
  **`ai_interactions`** (tokens, cost, model — hashes, no raw PII).
- **Audit:** accept/reject → `audit_log`. The `editorial_inbox_metrics_30d`
  view tracks accept-rate / latency / cost-per-accept.
- **RLS:** `ai_suggestions`/`editorial_inbox` editorial-only; **no
  authenticated INSERT** into `ai_suggestions`.

### PII / storage / redaction

- `ai_suggestions.payload_jsonb` is in the PII register ("may-contain") —
  PII-bearing kinds (voice intake) redact on display; editorial-only read.

---

## 24 · Audit-log event (derived — not a user form)

This table is **never written by a user form**. SECURITY-DEFINER triggers /
service writes append a row on every **trust-relevant** change.

### Row shape (written automatically)

```json
{
  "entity_type": "endorsement",
  "entity_id": "…e",
  "event": "endorsement_granted",
  "actor_id": "…doctor",
  "payload_jsonb": { "kind": "validate", "weight": 5.0 }
}
```

### Tables & columns written

- **`audit_log`** INSERT (append-only): `entity_type` (free text — spans every
  entity kind), `entity_id`, `event`, `actor_id`, `payload_jsonb`, `created_at`.

### Derived / counters / audit / storage / RLS / AI

- **Triggers fire on:** AI accept/reject, problem/circle stage transitions,
  stakeholder commitments, donation referrals, role grants/revokes, badge
  grants/revokes, endorsement grants/revokes.
- **RLS:** editorial read; **service/trigger insert only; no UPDATE/DELETE**.
  Monthly RANGE-partitioned at freeze; archive >12 months.
- **Not** here: page views/clicks (PostHog) and LLM calls (`ai_interactions`).

### PII / storage / redaction

- `payload_jsonb` is "may-contain" in the PII register — PII keys redacted;
  editorial-only.

---

## 25 · Notification creation (derived — not a user form)

Created by triggers / server actions on events the user should hear about;
the user only ever _reads/marks_ them.

### Row shape (written automatically)

```json
{
  "profile_id": "…u",
  "kind": "feature_request_shipped",
  "payload": { "feature_request_id": "…fr" },
  "channels": ["in_app", "email"]
}
```

### Tables & columns written

- **`notifications`** INSERT: `profile_id`, `kind`, `payload jsonb`,
  `channels[]`, `sent_at`. User action = UPDATE `read_at` (own rows).

### Derived / counters / audit / storage / RLS / AI

- **Fired by:** stakeholder invite, mission/milestone updates, endorsement
  received, feature-request `shipped`, Saathi state transitions, RSVP
  reminders. Delivery (email/SMS) is a downstream worker reading `channels[]`.
- **RLS:** owner read/update only; service insert.

### PII / storage / redaction

- `payload` is owner-only; no PII beyond what the owner already sees;
  in the PII register as "may-contain".

---

## 26 · Buy membership / ₹365 State Pass

### Form fields

| Field label | Example value          | Validation / notes                                      |
| ----------- | ---------------------- | ------------------------------------------------------- |
| Tier        | `state-pass` (₹365/yr) | from `membership_tiers`                                 |
| Pay         | Razorpay checkout      | UPI/card; this is SevaPremi's **own** revenue (allowed) |

### Sample payload (client starts a Razorpay order; server writes on webhook)

```json
{ "tier_slug": "state-pass", "local_circle_id": "…lc (optional)" }
```

### Tables & columns written

- **`transactions`** INSERT (immutable): `profile_id`, `tier_id`,
  `amount_paise=36500`, `kind='membership'`, `status='succeeded'`,
  `external_ref` (Razorpay payment id).
- **`subscriptions`** UPSERT: `profile_id`, `tier_id`, `status`,
  `current_period_end`, `external_ref` (Razorpay subscription id).
- **`wallets`** UPDATE membership-ledger balance (via stored proc).
- **`local_circle_members`** UPDATE `membership_status='active'`,
  `membership_expires_at` (when the pass is for a Local Circle).
- **`entitlements`** INSERT (optional): `key`, `granted_via='tier'`.

### Derived / counters / audit / storage / RLS / AI

- **Idempotency:** the Razorpay webhook lands in **`webhook_events`** (unique
  `(source,event_id)`); the service then writes the rows above.
- **RLS:** `wallets` / `transactions` / `subscriptions` are **service /
  stored-proc write only** — no direct authenticated insert; owner +
  platform-admin read. **Audit:** purchase → `audit_log`.
- **Custody:** this IS SevaPremi's own membership revenue — `wallets` /
  `transactions` exist exactly for this (NOT donations, which stay
  non-custodial referrals, flow 21).

### PII / storage / redaction

- No card/bank data stored (Razorpay holds it); only external refs.

---

## 27 · Raise a support request / complaint / grievance (+ support response)

> Distinct from **flag** (flow 8 — fast per-content report), **mediation**
> (heavy inter-party dispute), and **feature request** (flow 16). This is the
> ticketed support + conduct-grievance + DPDP data-request channel.

### Form fields

| Field label      | Example value             | Validation / notes                                                |
| ---------------- | ------------------------- | ----------------------------------------------------------------- |
| Kind             | `conduct`                 | support/account/payment/conduct/content/data_request/safety/other |
| Subject / body   | `Harassment in comments`  |                                                                   |
| About (optional) | a user / content / circle | `against_profile_id` or `subject_entity_*`                        |

### Sample payload (raise)

```json
{
  "kind": "conduct",
  "subject": "Harassment in comments on a problem",
  "body_md": "User X posted threats on /problems/…",
  "subject_entity_type": "content",
  "subject_entity_id": "…problem",
  "against_profile_id": "…userX"
}
```

### Tables & columns written

- **`support_tickets`** INSERT: `requester_id`, `kind`, `subject`, `body_md`,
  `subject_entity_type/_id`, `against_profile_id`, `status='open'`, `channel`,
  `locale`.
- **Support response:** **`support_ticket_messages`** INSERT
  (`author_role='support'`, `body_md`, `internal` for private notes);
  **`support_tickets`** UPDATE `status` / `assigned_to` / `resolution_md` /
  `resolved_at`.

### Derived / counters / audit / storage / RLS / AI

- **Derived:** **`notifications`** to the requester on each reply / resolution;
  **`audit_log`** on conduct/safety/data_request transitions; SLA via
  `sla_due_at` + `system_thresholds`.
- **Storage:** message `attachment` → `private-evidence` under
  `support/{ticket_id}/`.
- **RLS:** requester + support/editorial read; requester insert + reply;
  support/editorial triage/assign/resolve. **Internal notes (`internal=true`)
  are hidden from the requester.** Not public.
- **`data_request` kind** routes to the DPDP data-subject flow (export/delete).

### PII / storage / redaction

- `support_tickets.body_md` / `support_ticket_messages.body_md` are in the PII
  surface register (user-authored; may carry PII). Conduct/safety tickets and
  `against_profile_id` are sensitive — support/editorial only, redacted on
  export.

---

## Cross-cutting write-path summary

| Concern               | Where it lands                                                     | When                             |
| --------------------- | ------------------------------------------------------------------ | -------------------------------- |
| Lightweight signal    | `reactions` / `share_events` → counters on parent                  | every tap                        |
| Heavy weighted signal | `endorsements` (weight server-computed, badge-gated)               | expert/resident/funder action    |
| Private concern       | `flags` (never public; weighted auto-hide)                         | report                           |
| Stage movement        | `stage_transitions` (append-only) + `audit_log`                    | problem/circle progresses        |
| Quantified outcome    | `impact_metrics`                                                   | mission/subproject               |
| Any AI output         | `ai_suggestions` → `editorial_inbox` → human accept                | agent run                        |
| Trust-relevant change | `audit_log` (trigger, append-only)                                 | grants/transitions/referrals     |
| Heads-up to a user    | `notifications` (service)                                          | events affecting them            |
| Money                 | `donation_referrals` / `*_orders` (record only) + `webhook_events` | non-custodial, never escrow      |
| Any uploaded file     | bucket object + `(bucket,key,visibility)` triple on the row        | client→signed URL→server records |
| Translations          | `*_i18n` sidecar (`source='human'\|'machine'`)                     | publish / on-demand              |

**Three invariants visible in every flow:** (1) the agent only ever proposes
(`ai_suggestions`), a human accepts; (2) money is recorded, never held; (3)
RLS — not app code — decides who can write each row, with PII gated to
owner+editorial and `_safe` views for the rest.
