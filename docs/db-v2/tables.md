# SevaPremi v2 database — table catalog

> **Status:** DRAFT blueprint — awaiting founder approval. No SQL until
> approved. · **Date:** 21 May 2026
>
> Companion to [overview](overview.md), [decisions](decisions.md),
> [erd](erd.md). Per-table: columns, types, FKs, enums, indexes, RLS
> intent, PII flags, storage-key columns. RLS detail + negative tests →
> [rls-matrix](rls-matrix.md); storage → [storage-r2-map](storage-r2-map.md);
> old→new mapping → [migration-map](migration-map.md).

## Conventions (apply to every table unless noted)

- **PK** `id uuid primary key default gen_random_uuid()` unless a composite
  PK is stated.
- **Timestamps** `created_at timestamptz not null default now()`,
  `updated_at timestamptz not null default now()` (trigger-maintained).
- **Soft delete** `deleted_at timestamptz` on user-authored content; lists
  filter `deleted_at is null`.
- **Storage** is always the triple `<name>_bucket text`, `<name>_key text`,
  `<name>_visibility text check (in 'public','private','pii')` — **never**
  a full URL. Listed as "storage: `<name>` → bucket (visibility)".
- **i18n** UGC text lives in a `*_i18n` sidecar keyed `(parent_id, locale)`
  with `source text check (in 'human','machine')`; never overwrite source.
- **Provenance tags:** `EXISTS` (in live DB today) · `RENAME ← x` ·
  `GENERALISE ← x` (absorbs an existing table) · `NEW` (near-term) ·
  `NEW [fwd]` (modelled now, dormant until its feature ships).
- **RLS shorthand:** `public-read` = anon+auth SELECT; `owner` =
  `auth.uid() = …`; `editorial` = `is_editorial()`/`is_content_admin()`;
  `service` = service-role/SECURITY-DEFINER only (no authenticated INSERT).
- **Enums** are CHECK constraints mirrored from `packages/validators`; the
  full value set is frozen wide now (see [decisions C1](decisions.md)).
- **Canonical `entity_type` set** for the cross-cutting **attachment** tables
  (media, reactions, comments, flags, moderation*actions, revisions,
  entity_relations, entity_tags). \*\*Frozen \_wide* (R2 fix, 22 May 2026)** so
  every forward listable/attachable entity already has a value — a new
  attachment target is then data, never a CHECK edit:
  `content | action_circle | local_circle | event | stakeholder | profile |
organization | sevashop_listing | SwaVikas_track | SwaVikas_module |
yatra | webinar | kendra | compass_corpus_item | micro_grant`; each table
  declares its allowed subset (e.g. `media` allows the media-bearing types incl.
  `sevashop_listing`/`compass_corpus_item`/`micro_grant`/`yatra`/`SwaVikas_module`;
  `entity_tags` allows every listable type so A3's "one filter mechanism" reaches
  SevaShop/SwaVikas/yatras). **`problem` / `solution_template` / `idea` /
  `story` / `inspiration` / `news` are NOT entities — they are `content.type`
  values.** Tables with a different domain set:
  `endorsements` (`content | action_circle | organization | stakeholder` —
  org/stakeholder endorsement no longer needs an enum edit),
  `stage_transitions` (`content | action_circle`), `impact_metrics`
  (`content | action_circle | subproject`), `embeddings`
  (`content | tag | profile | action_circle`). **`audit_log.entity_type` is
  intentionally free text\*\* — it logs events across every entity kind, including
  ones outside the attachment set (badges, endorsements, charter versions, …).
  `auth_can_see` carries one CASE arm per value; adding an arm is a function
  update, never a table ALTER.
- **FK `ON DELETE` policy (frozen — decided 22 May 2026, R4 fix).** `ON DELETE`
  is a frozen schema property, so it is fixed per-FK now, by category:
  **(a)** intra-aggregate parent→child (`action_circle`→`subprojects`/
  `milestones`/`tasks`/`members`; `content`→`*_details`/`content_i18n`;
  `subproject`→`tasks`; `local_circle`→`local_circle_meetups`) = **`CASCADE`**;
  **(b)** cross-aggregate reference (`content.category_id`→`categories`,
  `*.locality_id`→`localities`, `action_circles.anchor_solution_id`→`content`)
  = **`RESTRICT`**; **(c)** actor/author references to `profiles`
  (`content.author_id`, `endorsements.user_id`, `audit_log.actor_id`,
  `*.created_by`/`added_by`/`reporter_id`) = **`SET NULL` with a tombstone** —
  DPDP erasure (consent-and-dpdp §7) **pseudonymises** the `profiles` row (clears
  PII, sets an `anonymised` flag) and **retains the uuid as a non-PII
  pseudonymous key** so append-only history (`audit_log`, `endorsements`,
  `revisions`) survives erasure intact; **(d)** polymorphic by-uuid links
  (`ai_suggestions.intent_id`, attachment `entity_id`, `source_track_id`,
  `campaign_id`) have **no DB FK** — nothing to cascade. Per-table exceptions are
  noted inline.
- **This catalog shows _key_ columns, not every column.** The exhaustive
  per-column **preserve / rename / drop-with-reason** ledger for the 43
  existing tables lives in [migration-map](migration-map.md) Part 2b — that is
  the authoritative "nothing silently dropped" proof.

Rough total: **~120 tables**. Counts per cluster are in each heading.

---

## Cluster 0 · Extensions & global objects

- **Extensions:** `pgcrypto` (gen_random_uuid), `pg_trgm` (fuzzy dedup),
  `postgis` (geography), `pgvector` (embeddings), `pgsodium` (PII encrypt),
  `pg_cron` (nightly jobs), `citext` (usernames/emails).
- **Service accounts** (in `auth.users`, EXISTS): `editorial@sevapremi.com`
  `e0000000-…-001`, `research@sevapremi.com` `…-002`. `is_editorial()` keys
  off the editorial UUID.
- **No AI/agent DB role.** Agentic writes use the service-role key into
  `ai_suggestions` only; domain tables have no agent INSERT. (Hard rule 3.)
- **Helper fns (EXISTS, carried forward):** `set_updated_at`,
  `handle_new_user`, `is_super_admin`, `is_content_admin`, `is_editorial`,
  `is_saathi_admin`, `is_verifier`, `is_verifier_for_category`,
  `get_user_tier`, `flag_weight`, `resolve_threshold`, `can_moderate`,
  `find_similar_posts`. **New:** `auth_can_see(entity_type, entity_id)`
  (powers polymorphic RLS), `redact_phone`, `redact_aadhaar_last4`,
  `redact_dob`, `redact_full_address`, `redact_pan_last4` (for
  `youth_payouts`/`partner_payouts`), `coarsen_geo` (jitters/snaps precise
  lat/lng to a coarse cell for public reads — C7). _(Last two added
  22 May 2026 to close the PII-fn gap.)_

---

## Cluster 1 · Identity & preferences (11 tables)

#### `profiles` · EXISTS (extended)

Public per-user identity; 1:1 with `auth.users`.

- cols: `id uuid pk =auth.users.id`, `username citext unique`,
  `display_name`, `avatar` (storage triple), `bio`, `personas text[]`,
  `primary_locality_id FK→localities`, `kind "personal|family|org_rep"`,
  `is_public bool`, `is_under_18 bool`, `guardian_id FK→profiles`,
  `identity_suppressed bool`, `is_placeholder bool` (scraped/unclaimed),
  `claimed_by FK`, `claimed_at`, `reputation int`, `tour_completed_at`,
  `consent_jsonb jsonb`, `locale text`.
- idx: `username`, `primary_locality_id`, GIN `personas`.
- rls: public-read where `is_public`; write owner. Under-18 rows:
  `identity_suppressed` hides name/avatar from public views.
- pii: none stored raw here (contact PII lives on typed tables); `bio` UGC.

#### `profiles_i18n` · NEW

Bio/tagline translations.

- cols: `(profile_id FK, locale) pk`, `bio`, `tagline`, `source`.
- rls: mirror parent.

#### `organizations` · MERGED → `stakeholders` (E1, 22 May 2026)

**Removed.** Folded into the unified `stakeholders` entity (cluster 7): an
organisation is a `stakeholders` row with `is_account=true` + the account columns
(`flags` 80G/12A/FCRA/CSR, `onboarding_status`). Every `*_org_id`/`ngo_id` FK
repoints to `stakeholders`. See [decisions E1](decisions.md).

#### `stakeholder_members` · RENAME ← `org_members` (E1)

M:N profile↔stakeholder — members who act on a stakeholder-account's behalf.

- cols: `(stakeholder_id FK→stakeholders, profile_id FK) pk`,
  `role "owner|admin|member|viewer|supporter|leader"` (a SevaPremi can be part
  of / supporting / leading many entities), `joined_at`.
- rls: read entity members; write entity owner/admin.

#### `user_preferences` · NEW

Typed settings + sparing escape hatch.

- cols: `profile_id pk FK`, `notify_email bool`, `notify_sms bool`,
  `notify_inapp bool`, `notify_digest "off|weekly|daily"`, `locale`,
  `theme "system|light|dark"`, `privacy_searchable bool`,
  `privacy_show_locality bool`, `extras jsonb` (only here).
- rls: owner.

#### `user_follows` · GENERALISE ← (none today; conceptual `follows`)

Polymorphic follow.

- cols: `(follower_id FK, entity_type, entity_id) pk`,
  `entity_type "locality|tag|action_circle|local_circle|profile|planning_region|stakeholder"`,
  `created_at`.
- idx: `(entity_type, entity_id)`, `(follower_id, entity_type)`.
- rls: owner write; read owner (+ public follower counts via view).

#### `user_interests` · EXISTS

Nightly-computed personalization profile.

- cols: `profile_id pk`, `top_categories text[]`, `top_tags text[]`,
  `top_localities uuid[]`, `preferred_langs text[]`, `reading_level`,
  `opted_out bool`, `last_computed_at`.
- rls: owner (+ super_admin). Written by pg_cron/service.

#### `digest_subscriptions` · GENERALISE ← `locality_digest_subscribers`

Auto-renewing locality digest (Razorpay).

- cols: `profile_id FK (nullable)`, `email citext`, `locality_id FK`,
  `locale`, `tier "free|99|499|999"`, `razorpay_customer_id`,
  `razorpay_subscription_id`, `status "pending|active|paused|cancelled"`,
  `consent_marketing bool`, `unsubscribe_token unique`.
- idx: unique `(email, locality_id)`.
- rls: owner/editorial. pii: `email` (redact_email, `_safe` view —
  EXISTS pattern); razorpay ids dropped from `_safe` view.

#### `notifications` · NEW

In-app/email/SMS notifications.

- cols: `profile_id FK`, `kind`, `payload jsonb`, `channels text[]`,
  `read_at`, `sent_at`.
- idx: `(profile_id, read_at)`.
- rls: owner.

#### `invites` · NEW

Referral / role invites.

- cols: `inviter_id FK`, `token unique`, `target_contact` (pii),
  `scope "platform|action_circle|local_circle|org|stakeholder"`,
  `scope_id uuid`, `status "pending|accepted|expired|revoked"`, `expires_at`.
- rls: inviter + editorial. pii: `target_contact` (phone/email) — redact.

#### `consent_receipts` · NEW [fwd]

DPDP / POCSO / story consent ledger (uniform registry).

- cols: `subject_profile_id FK`, `purpose "dpdp_personalization|dpdp_attribution|pocso_youth|beneficiary_story|beneficiary_voice|named_in_story"`,
  `granted_by FK (guardian for minors)`, `consented_at`, `revoked_at`,
  `evidence` (storage triple), `data_ref`, `metadata jsonb`.
- rls: subject + editorial. Append-only (revoke = set `revoked_at`).

#### `reformed_actor_re_entries` · NEW [fwd]

Scoped re-entry after harm (Charter §).

- cols: `profile_id FK`, `affected_circle_id`, `harm_statement` (storage),
  `consent_vote_summary jsonb`, `probation_end_at`, `scope`, `status`,
  `last_reviewed_at`, `revoked_at`.
- rls: editorial/elders only. pii-sensitive.

---

## Cluster 2 · Authority, roles & trust (5 tables)

#### `authority_credentials` · NEW

Granted, domain-scoped badges (drive endorsement weight).

- cols: `user_id FK`, `kind` (closed enum, 16 values — see
  [decisions A4](decisions.md)), `scope text` (domain, e.g. `cardiology`),
  `evidence` (storage triple → private-evidence), `verified_by FK`,
  `verified_at`, `revoked_at`, `expires_at`,
  `source_track_id uuid` (nullable, app-validated, **no DB FK** —
  SwaVikas_tracks is forward/on-ship, so a real FK would force a banned later
  ALTER; R1 fix 22 May 2026, mirrors the ai_suggestions.intent_id discipline),
  `notes`.
- idx: `(user_id, kind)`, partial `where revoked_at is null`.
- rls: public-read (badge display) where active; write editorial/verifier.
- storage: `evidence` → private-evidence (pii).

#### `platform_roles` · RENAME ← `moderator_roles`

Staff/admin role grants, scope-able.

- cols: `user_id FK`, `role "super_admin|content_admin|moderator|limits_admin|saathi_admin|verifier"`,
  `scope_locality_id`, `scope_language`, `scope_category`, `granted_by`,
  `granted_at`, `revoked_at`.
- idx: partial unique on active grants.
- rls: self-read + super_admin write.

#### `endorsements` · GENERALISE ← `post_verifications` (+ conceptual `post_endorsements`)

Heavy, weighted, evidence-bearing, revocable; polymorphic.

- cols: `entity_type "content|action_circle|organization|stakeholder"`, `entity_id`, `user_id FK`,
  `kind "validate|verify_local|amplify|fund_committed"`, `evidence` (storage),
  `comment`, `weight numeric`, `formula_version int`, `domain_match numeric`,
  `geo_lat`, `geo_lng` (for verify_local), `granted_at`, `revoked_at`,
  `weight_overridden bool`.
- idx: `(entity_type, entity_id)`, `(user_id)`.
- rls: public-read; write owner with badge gate (validate/amplify);
  revocation = new state, never DELETE. Audited to `audit_log`.
- storage: `evidence` → user-uploads (public) or private-evidence.

#### `user_trust_metrics` · NEW

Nightly-cached trust score.

- cols: `user_id pk FK`, `badges_count`, `problems_reported`,
  `validations_given`, `missions_led`, `missions_succeeded`,
  `endorsements_received_weighted numeric`, `score numeric` (clamp 0–100),
  `formula_version int`, `last_computed_at`.
- rls: public-read score; write pg_cron/service.

#### `outcome_verifications` · NEW [fwd]

Independent 6/12/24-month attestation of mission outcomes.

- cols: `action_circle_id FK`, `verifier_id FK`, `milestone "m6|m12|m24"`,
  `scheduled_at`, `completed_at`, `attested_metric`, `attested_value numeric`,
  `evidence_keys jsonb` (storage triples), `discrepancy_note`,
  `audit_status "pending|attested|disputed"`.
- rls: public-read; write verifier (reverse-COI: cannot have endorsed the
  circle — enforced by trigger). Audited.

---

## Cluster 3 · Location (7 tables)

#### `localities` · EXISTS (extended; `type`→`layer`)

Geography nodes (9 Location Layers — ADR 001/004).

- cols: `slug`, `layer "neighbourhood|locality|area_cluster|sub_region|city|district|state|macro_region|country"`,
  `parent_id FK→localities`, `path text[]` (trigger-built),
  `canonical_url_path text unique`, `lgd_code text unique`, `aliases text[]`,
  `pincodes text[]`, `name`, `name_local`, `center geography(point)`,
  `boundary geography(polygon)`, `osm_admin_level smallint`, `archetype`,
  `is_emergent_site bool`, `metadata jsonb`.
- idx: unique `(parent_id, slug)`; `canonical_url_path`; `lgd_code`;
  GIST `center`, GIST `boundary`; GIN `pincodes`.
- rls: public-read; write editorial.

#### `localities_i18n` · NEW (generalises `name_local`)

Locality display names per locale.

- cols: `(locality_id FK, locale) pk`, `name`, `source`.

#### `locality_relations` · NEW [fwd] (ADR 001/002 DAG sidecar)

Non-tree relations (also_in / services / informally_part_of).

- cols: `(from_locality_id FK, to_locality_id FK, kind) pk`,
  `kind "also_in|services|informally_part_of"`.
- rls: public-read; editorial write.

#### `locality_disambiguations` · NEW (ADR 002)

Bare-slug → canonical resolution.

- cols: `short_slug text pk`, `resolution "redirect|disambiguate"`,
  `canonical_path text`, `candidates_jsonb jsonb`.
- rls: public-read; editorial/pg_cron write.

#### `planning_regions` · NEW (ADR 005)

NCR/MMR/metro statutory overlays (not a layer).

- cols: `slug unique`, `name`, `authority`, `established_at date`,
  `geom geography(multipolygon)`, `primary_state_id FK→localities`,
  `cross_border bool`, `metadata jsonb`.
- rls: public-read; editorial write.

#### `locality_planning_regions` · NEW (ADR 005)

M:N locality↔planning region.

- cols: `(locality_id FK, planning_region_id FK) pk`,
  `inclusion "full|partial"`.
- rls: public-read; editorial write.

#### `locality_saturation_metrics` · NEW [fwd]

Per-site bloom metrics (Kendra activation, investor narrative).

- cols: `locality_id pk FK`, `saathi_count`, `active_mission_count`,
  `solution_template_count`, `llf_member_count`, `households_reached`,
  `mrr_paise`, `last_computed_at`.
- rls: public-read aggregate; write pg_cron.

---

## Cluster 4 · Content core + sidecars (13 tables)

#### `content` · RENAME ← `posts`

Universal shareable atom; one row per problem/idea/solution/story/inspiration/news.

- cols: `type "problem|idea|solution_template|story|inspiration|news"`,
  `slug unique`, `author_id FK`, `locality_id FK`, `category_id FK→categories`,
  `source_lang`, `source_modality "text|voice|image_ocr"`,
  `visibility "public|unlisted|private"`,
  `moderation_state "visible|under_review|hidden|removed"`,
  `current_stage text`, `stage_entered_at`, `canonical_content_id FK→content`
  (dedup/merge), `is_editorial bool`, `static_og` (storage triple),
  `geo_blocked_in text[]`, `tags_cache text[]` (denorm read-cache,
  **trigger-maintained from `entity_tags`** — the source of truth; a
  consistency test asserts no drift), `adopted_from_editorial bool`,
  `adopted_at`, `adopted_by FK` (editorial-adopt, preserved from `posts`),
  counters `like_count`, `verify_count`,
  `save_count`, `share_count`, `comment_count`, `flag_count`, `view_count`.
- idx: `slug`; `(type, moderation_state, visibility)`; `locality_id`;
  `category_id`; `current_stage`; GIN `tags_cache`.
- rls: public-read where `visibility='public' and moderation_state='visible'`
  and not deleted, else author/moderator; write author + `can_moderate`.

#### `content_i18n` · RENAME ← `post_i18n`

Per-locale title + body + FTS.

- cols: `(content_id FK, locale) pk`, `title`, `body_md`, `summary_md`,
  `search_tsv tsvector generated`, `source "human|machine"`.
- idx: GIN `search_tsv`.
- rls: mirror parent.

#### `problem_details` · EXISTS

- cols: `content_id pk FK`, `severity smallint (1–5)`,
  `status "reported|acknowledged|in_progress|resolved|archived"`,
  `pincode`, `lat`, `lng`, `beneficiary_count int`.
- (north-star `current_stage` lives on `content`; `status` is the
  problem-specific operational sub-state.)
- rls: mirror parent; status move gated to author/assigned/editorial.

#### `idea_details` · EXISTS

- cols: `content_id pk FK`, `parent_problem_id FK→content (type=problem)`,
  `summary_md`. Trigger enforces parent type.
- rls: mirror parent.

#### `solution_details` · EXISTS (extended)

- cols: `content_id pk FK`, `methodology_md`, `materials_required text[]`
  (non-taxonomy shopping list — stays an array), `estimated_duration_days`,
  `estimated_cost_inr_min`, `estimated_cost_inr_max`, `estimated_volunteers_min`
  (all preserved from today's `solution_details`),
  `workflow_state "draft|in_review|active|rejected|archived"` (was `status`
  with `verified`→`active`, `retired`→`archived`), `beneficiary_validation_status "pending|validated|waived"`,
  `submitted_for_review_at`, `verified_by FK`, `verified_at`,
  `verification_notes`, `rejected_at`, `rejected_reason`, `adopted_count`,
  `inspired_by_content_id FK`.
- rls: public-read where `workflow_state='active'`; author (draft) +
  verifier-for-category + editorial.

#### `story_details` · NEW (P4; type=story shipped today as a bare type)

- cols: `content_id pk FK`, `kind "success|failure|interim"`,
  `action_circle_id FK (nullable)`, `problem_content_id FK (nullable)`,
  `metrics jsonb`, `captured_at`, `is_final bool`.
- rls: mirror parent.

#### `inspiration_details` · EXISTS

- cols: `content_id pk FK`, `source_url`,
  `source_platform "youtube|x|news|blog|facebook|instagram|tiktok|other"`,
  `source_creator_handle`, `source_language`, `source_thumbnail` (storage
  triple) — both preserved; `applicable_categories`/`applicable_locality_types`
  → `entity_tags`,
  `inspires_solution_id FK`,
  `workflow_state "draft|in_review|active|rejected"` (was
  `verification_status`, unified), `verified_by`, `verified_at`.
- rls: public-read where active; author/editorial otherwise.

#### `content_duplicate_suggestions` · RENAME ← `post_duplicate_suggestions`

- cols: `content_id FK`, `suggested_canonical_id FK`, `score numeric`,
  `source "heuristic|user|ai"`, `status "open|accepted|rejected"`,
  `suggested_by`.
- rls: author-of-either / moderator.

#### `content_features` · RENAME ← `post_features`

Time-boxed pinning.

- cols: `content_id FK`, `scope "homepage|locality|category|tag"`,
  `scope_value`, `priority`, `starts_at`, `ends_at`, `featured_by`.
- rls: public-read; write `can_moderate`.

#### `retrospectives` · NEW (CLAUDE.md `problem_retrospectives`)

One row per closed problem/mission — AI pattern corpus + investor narrative.

- cols: `entity_type "content|action_circle"`, `entity_id`,
  `outcome "success|abandoned"`, `body_md`, `metrics jsonb`,
  `authored_by FK`, `authored_at`.
- rls: public-read; author/editorial write.

#### `solution_template_steps` · NEW [fwd] (DAG executor)

- cols: `solution_content_id FK`, `step_type FK→solution_template_step_types`,
  `title`, `body_md`, `inputs_schema jsonb`, `outputs_schema jsonb`,
  `roles_required text[]`, `is_optional bool`, `est_minutes int`.
- rls: mirror parent solution.

#### `solution_template_step_types` · NEW [fwd]

Lookup of executor kinds.

- cols: `slug pk`, `label`, `description`, `executor "human|agent|hybrid"`,
  `parallelisable bool`.
- rls: public-read; editorial write.

#### `solution_template_edges` · NEW [fwd]

DAG edges (acyclicity enforced by trigger fn).

- cols: `solution_content_id FK`, `from_step_id FK`, `to_step_id FK`,
  `kind "then|requires|optional"`.
- rls: mirror parent.

> **Run-time execution tables** (`solution_runs`, `solution_run_steps`,
> `solution_run_step_assignments`) are catalogued in cluster 19 (they bind
> to `ai_suggestions`/agents); cross-referenced here.

---

## Cluster 5 · Cross-cutting attachments (9 tables, polymorphic)

All carry `(entity_type, entity_id)` over a closed enum and are RLS-guarded
by `auth_can_see(entity_type, entity_id)`.

#### `media` · GENERALISE ← `post_media`

Images / video / audio for any entity; a11y-checked.

- cols: `entity_type "content|action_circle|local_circle|event|sevashop_listing|compass_corpus_item|micro_grant|yatra|SwaVikas_module"` (story is
  `content`; R2 fix 22 May 2026 widens to media-bearing forward types),
  `entity_id`, `kind "image|video|audio"`, file (storage triple),
  `alt_text`, `captions` (storage triple), `transcript` (PII-classified),
  `width int`, `height int`, `duration_s int`, `position int`, `created_by FK`.
- constraint: image⇒alt_text; video⇒captions|transcript; audio⇒transcript.
- idx: `(entity_type, entity_id, position)`.
- rls: mirror parent visibility; insert by parent author. Immutable.
- storage: `file`/`captions` → public-media or post-media-private.

#### `reactions` · GENERALISE ← `post_reactions`

Lightweight, multi-kind per user.

- cols: `(entity_type, entity_id, user_id, kind) pk`,
  `kind "like|verify|save|share"`.
- rls: public-read; owner write. Triggers maintain parent counters.

#### `comments` · NEW (CLAUDE.md polymorphic comments)

Flat + one reply level.

- cols: `commentable_type "content|action_circle|local_circle|event|sevashop_listing|SwaVikas_track|SwaVikas_module|yatra|webinar"`
  (R2 fix 22 May 2026 — forward discussion surfaces pre-added so reviews/Q&A on
  listings/learning/yatras need no CHECK edit),
  `commentable_id`, `author_id FK`, `body_md`, `parent_comment_id FK`
  (trigger forbids reply-to-reply), `moderation_state "visible|hidden|removed"`,
  `flagged_at`, `flagged_reason`, `edited_at`.
- idx: `(commentable_type, commentable_id, created_at)`.
- rls: read where visible; author write (15-min edit) / editorial. Rate
  limit 1/30s/user/entity (validator + `rate_limit_*`).

#### `flags` · GENERALISE ← `post_flags`

Private reports (anon allowed); never public.

- cols: `entity_type`, `entity_id`, `reporter_id FK (nullable=anon)`,
  `reason "spam|abuse|misinformation|off_topic|duplicate|illegal|other"`,
  `status "open|reviewing|upheld|dismissed"`, `resolved_by`, `resolved_at`.
- rls: reporter/moderator read; anon+auth insert; moderator update. Weighted
  auto-hide via `flag_weight` + `system_thresholds`.

#### `moderation_actions` · GENERALISE ← `post_moderation_actions`

Append-only moderation audit.

- cols: `entity_type`, `entity_id`, `moderator_id FK`,
  `action "hide|unhide|remove|restore|feature|unfeature|warn_author|adopt_editorial|lock|unlock"`,
  `reason`.
- rls: target author / moderator read; moderator insert; no update/delete.

#### `revisions` · GENERALISE ← `post_revisions`

Append-only before-snapshot of edited text.

- cols: `entity_type`, `entity_id`, `locale`, `editor_id`, `title_before`,
  `body_before`.
- rls: author/moderator read; service (trigger) insert only.

#### `entity_relations` · GENERALISE ← `post_relations`/`problem_relations`

Typed edges between entities (the graph layer).

- cols: `(from_type, from_id, to_type, to_id, kind) pk`,
  `kind "related_to|causes|caused_by|duplicate_of|derived_from|parent_of|child_of|addresses"`,
  `created_by FK`, `evidence_md`, `strength numeric`.
- idx: `(from_type, from_id)`, `(to_type, to_id)`.
- rls: read mirrors both endpoints' visibility; author/editorial write.

#### `share_events` + `share_attributions` · GENERALISE ← `post_share_events`/`share_attributions`

Append-only share log + 10-day referral chain.

- `share_events`: `entity_type`, `entity_id`, `channel`,
  `user_id (nullable)`, `ip_hash`. Drives counters via trigger.
  **PARTITION BY RANGE (created_at) monthly** (R3 fix 22 May 2026 — append-only;
  partitioned at freeze, not converted later).
- `share_attributions`: `share_event_id pk FK`, `ref_code unique`,
  `attributed_user_id`, `attributed_at`.
- rls: author-of-entity / moderator read; anon+auth insert events;
  attributions service-only. pii: `ip_hash` (hashed).

#### `referral_clickthroughs` · RENAME ← `story_to_vastra_clickthroughs`

Outbound referral-chip click log (Vastra dropped; generalised for SevaShop
story chips + future outbound partners — migration-map row 34).

- cols: `entity_type "content|sevashop_listing"`, `entity_id`, `target_kind`,
  `target_ref`, `clicked_by FK (nullable=anon)`, `ip_hash`, `clicked_at`.
- rls: entity author / editorial read; anon+auth insert. pii: `ip_hash` (hashed).
  _(Catalog + RLS entry added 22 May 2026 to close the renamed-orphan gap.)_

---

## Cluster 6 · Taxonomy & facets (6 tables)

#### `tags` · RENAME ← `tag_registry`

Canonical tag registry (one filter mechanism).

- cols: `id uuid pk`, `slug unique`,
  `category "sector|cause|skill|locality_type|persona|other"`,
  `status "active|suggested|deprecated"`, `aliases text[]` (synonyms —
  preserved from `tag_registry`), `replaces_with FK→tags`,
  `usage_count int`, `approved_by`, `approved_at`.
- idx: `slug`, `(category, status)`.
- rls: public-read; content_admin write (+ trigger upsert of `suggested`).

#### `tags_i18n` · NEW (extract from `tag_registry.display_label_i18n jsonb`)

- cols: `(tag_id FK, locale) pk`, `label`, `source`.
- rls: public-read; content_admin write.

#### `entity_tags` · NEW (replaces all `*.tags text[]`)

The one polymorphic tag join.

- cols: `(entity_type, entity_id, tag_id FK) pk`,
  `entity_type` (canonical set — see Conventions; solution/inspiration/story
  are `content`, not entities), `added_by FK`, `added_at`.
- idx: `(tag_id, entity_type)`, `(entity_type, entity_id)`.
- rls: read mirrors parent; write parent author/editorial.

#### `categories` · NEW (promote the 15-bucket enum; CLAUDE.md `problem_categories`)

Hierarchical sector facet (the `content.category_id` target).

- cols: `slug unique`, `parent_id FK→categories`, `depth smallint (1–3)`,
  `name` (+ `categories_i18n` sibling), `sort int`.
- rls: public-read; editorial write.

#### `categories_i18n` · NEW (sibling — was referenced only parenthetically)

Per-locale category names (uniform `*_i18n` pattern).

- cols: `(category_id FK→categories, locale) pk`, `name`, `source`.
- rls: public-read; editorial write. _(Standalone catalog entry added
  22 May 2026 to close the reference-without-definition gap.)_

#### `category_meta` · EXISTS (now FK'd)

Sensitivity flags for the auto-hide guardrail.

- cols: `category_id pk FK→categories` (was free-text `category`),
  `sensitive bool`, `notes`.
- rls: public-read; super_admin write.

---

## Cluster 7 · Stakeholders (5 tables)

#### `stakeholders` · EXISTS (extended; absorbs `organizations` per E1)

The unified directory of every **non-person actor** — govt bodies, NGOs, RWAs,
corporates, schools, families, named individuals, and **offices**. `is_account`
distinguishes a passive directory entry from a live account with members.

- cols: `slug unique`, `name`,
  `kind "govt_body|ngo|rwa|individual|media|corporate|school|family|office|other"`
  (`office` added per E4),
  `jurisdiction_layer` (9-value, was 11-value `jurisdiction_scope` — see
  ADR 004 mapping), `jurisdiction_value`, `cross_border bool` (NEW — carries
  the ex-`international` scope), `pincode`, `district`, `state`, `website`,
  `description`, `locality_id FK`,
  `is_account bool` (E1 — true = account with members via `stakeholder_members`),
  `flags jsonb` (80G/12A/FCRA/CSR — display only), `onboarding_status`,
  `category` (A–J — **legacy mirror, retained**; D5 hybrid 22 May 2026: stakeholders are **also** tagged via `entity_tags` (`entity_type='stakeholder'`) for unified A3 filtering — see backfill B10), `primary_lever "regulate|fund|implement|advocate|monitor|service_delivery"`,
  `mandate_summary`, `citizen_grievance_channel`, `key_programs`,
  `contact_email` (pii), `contact_phone` (pii), `logo` (storage triple),
  `state_code`, `city_slug`, `source`, `verified bool`, `verified_by`,
  `verified_at`, `last_verified_year`.
- idx: unique `(name, jurisdiction_layer, jurisdiction_value)` (idempotent
  CSV import); `locality_id`; `kind`.
- rls: public-read where `verified`; creator (while unverified) / editorial.
- pii: `contact_email`, `contact_phone` → add `redact_*` + `stakeholders_safe`
  view (closes today's gap).

#### `entity_stakeholders` · GENERALISE ← `content_stakeholders` / `problem_stakeholders` (E3)

Polymorphic M:N — which stakeholders are involved with a Problem **or** an Action
Circle. (Today a mission reaches stakeholders only transitively via its problems;
this links them directly.)

- cols: `(entity_type "content|action_circle", entity_id, stakeholder_id FK, relation) pk`,
  `relation "responsible|contributor|affected|supporter|funder"` (expert-reviewed
  vocab; replaces `owner|notified|follower`; `funder` added per E6), `added_by`,
  `added_at`, `notified_at` (only mutable col).
- idx: `(entity_type, entity_id)`, `(stakeholder_id)`.
- rls: mirror parent (content or circle) + editorial.

#### `government_schemes` · NEW [fwd] (data-model.md; original roadmap)

Public scheme directory.

- cols: `slug unique`, `ministry`, `title`, `scheme_code`, `summary_md`,
  `eligibility_md`, `url`, `scope "central|state|district"`,
  `state_locality_id FK`, `sdg_target_ids uuid[]`.
- rls: public-read; editorial write.

#### `content_schemes` · NEW [fwd]

M:N content↔scheme.

- cols: `(content_id FK, scheme_id FK) pk`, `relevance "direct|partial"`.
- rls: mirror parent.

#### `office_holders` · NEW [fwd] (E4 — first-class, rotation-aware positions)

Term-bounded tenure: who holds a stakeholder-**office**, for what period. The
office (`stakeholders` with `kind='office'`) persists; holders rotate.

- cols: `office_id FK→stakeholders`,
  `holder_profile_id FK→profiles (nullable=vacant)`, `role_title`,
  `term daterange`, `status "active|ended|vacant|interim"`,
  `source "elected|appointed|hereditary|administrative"`, `endorsed_by FK`,
  `evidence` (storage triple), `notes`.
- trigger: **≤1 `active` tenure per office** (interim allowed); a handover closes
  `term` + sets `status='ended'` + INSERTs a new row — **append-only succession**,
  never overwrite.
- idx: `(office_id, status)`; **GIST `term`** (for `term @> date` — "who held it
  when").
- rls: public-read (who holds public office is public); editorial/forum write.
  The holder's `authority_credentials.expires_at` aligns with `term` so
  trust-weight lapses on exit. Generalises `saathi_assignments` (kept separate).

---

## Cluster 8 · Action Circles / missions (10 tables)

#### `action_circles` · NEW (the local execution unit; E5)

Heavyweight execution unit, led by ≤3 SevaLeaders; optionally belongs to a
`missions` row (`mission_id`). ("Mission Circle" label retired per E5.)

- cols: `slug unique`, `name`, `description_md`,
  `anchor_solution_id FK→content (nullable)`, `locality_id FK`,
  `layer` (9-value, scope), `cover` (storage triple),
  `status "draft|recruiting|running|completed|archived|stalled"`,
  `current_stage`, `stage_entered_at`, `visibility "public|invited"`,
  `is_open bool`, `changeleader_count smallint` (≤3 trigger),
  `mission_id uuid` (nullable, app-validated, **no DB FK** — `missions` is
  forward/on-ship; an Action Circle may stand alone or belong to a Mission;
  E5 + R1), counters.
- idx: `slug`; `(status, layer, locality_id)`; `current_stage`.
- rls: public-read where public; write members per role / editorial.

#### `action_circle_members` · NEW

- cols: `(circle_id FK, profile_id FK) pk`,
  `role "leader|coordinator|contributor|volunteer"` (E6 — `funder` dropped;
  funders are `fund_committed` endorsements / `donation_referrals`), `joined_at`,
  `left_at`, `invited_by`.
- rls: read circle members + public counts; write leader/self-join.

#### `action_circle_problems` · NEW

M:N circle↔problem (a circle records the problem(s) it addresses; create-now
because P3.0 circles link their originating problem at launch).

- cols: `(circle_id FK, content_id FK) pk`, `role`, `added_by`, `added_at`.
- rls: mirror circle.

#### `subprojects` · NEW

- cols: `circle_id FK`, `kind "research|funding|events|promotion|outreach|advocacy|monitoring|legal_action|procurement|other"` (R5: `legal_action`/`procurement` pre-added 22 May 2026 — pending-decisions named them as likely),
  `name`, `goal_md`, `lead_profile_id FK`,
  `status "draft|active|completed|archived"`, `budget_paise bigint`,
  `started_at`, `completed_at`.
- rls: mirror circle.

#### `milestones` · NEW

- cols: `circle_id FK`, `subproject_id FK (nullable)`, `title`,
  `description_md`, `target_date`, `completed_at`, `evidence_content_id FK`,
  `status`, `created_by`.
- rls: mirror circle.

#### `tasks` · NEW

- cols: `circle_id FK` (E6 — every task belongs to a circle; enables a flat
  checklist with no subproject/milestone), `subproject_id FK (nullable)`,
  `milestone_id FK (nullable)`, `title`,
  `kind "crowdfund|vendor_hire|volunteer|docs|event|outreach|other"`,
  `assignee_profile_id FK`, `status`, `due_on`.
- rls: mirror circle.

#### `circle_obstacles` · NEW

- cols: `circle_id FK`, `category "funding|regulatory|stakeholder_unresponsive|data_missing|community_disagreement|expertise_gap|unclear_ownership|other"`,
  `description`, `reported_by`, `reported_at`, `resolved_at`.
- rls: mirror circle.

#### `impact_metrics` · GENERALISE (polymorphic; mission KPIs)

Quantified outcomes for any actionable entity.

- cols: `entity_type "action_circle|content|subproject"`, `entity_id`,
  `metric_name`, `value numeric`, `unit`, `sdg_target_id`, `verifier_id FK`,
  `recorded_at`.
- rls: public-read; circle leader/verifier write.

#### `stage_transitions` · GENERALISE (polymorphic; CLAUDE.md `problem_stage_transitions`)

Append-only north-star stage log.

- cols: `entity_type "content|action_circle"`, `entity_id`,
  `from_stage`, `to_stage`, `occurred_at`, `actor_id`, `reason`.
- idx: `(entity_type, entity_id, occurred_at)`.
- rls: public-read; service/trigger insert; no update/delete.

#### `missions` · RENAME ← `campaigns` (E5 — first-class strategic parent)

A strategic programme at **National / State / District** scope; Action Circles
optionally belong to one (`action_circles.mission_id`). The P-P-N-C governance
overlay attaches **here**, not to each circle.

- cols: `slug unique`, `name`, `description_md`, `owner_profile_id FK`,
  `locality_id FK`, `scope_layer "district|state|macro_region|national"` (E5),
  `status`.
- rls: public-read; owner/editorial.

> **Mission P-P-N-C governance overlay** is cluster 16-adjacent but anchored on
> `missions` (E5 — not each circle); tables `mission_governance`,
> `ppnc_participation`, `government_cap_log`, `ppnc_exits`,
> `og_dataset_references`, `government_collaboration_log`,
> `election_window_blackouts` are catalogued in cluster 18-gov below.

---

## Cluster 9 · Local Circles & SevaMilan (5 tables)

#### `local_circles` · NEW

Neighbourhood membership circles (₹365 State Pass).

- cols: `slug unique`, `name`, `locality_id FK`, `description_md`,
  `cover` (storage triple), `membership_fee_paise int (default 36500)`,
  `host_profile_id FK`, `status "forming|active|paused|archived"`, counters.
- rls: public-read; host/editorial write.

#### `local_circle_members` · NEW

- cols: `(circle_id FK, profile_id FK) pk`, `role "host|member"`,
  `joined_at`, `membership_status "active|lapsed"`, `membership_expires_at`,
  `membership_payment_ref` (Razorpay).
- rls: read members + public count; self-join + host.

#### `local_circle_meetups` · NEW

Recurring circle sessions (own RSVP path).

- cols: `local_circle_id FK`, `title`, `agenda_md`, `starts_at`, `ends_at`,
  `meeting_place_id FK (nullable)`, `recurrence_rule text`,
  `status "scheduled|cancelled|completed"`.
- rls: mirror circle.

#### `local_circle_meetup_rsvps` · NEW

- cols: `(meetup_id FK, profile_id FK) pk`,
  `status "going|maybe|declined"`, `rsvped_at`, `attended_at`.
- rls: self + host.

#### `meeting_places` · NEW

Directory of physical meeting places.

- cols: `slug`, `name`, `locality_id FK`, `address` (pii — full_address),
  `geo geography(point)`, `capacity int`, `kind`, `contact` (pii).
- rls: public-read (coarse); editorial/host write. pii: `address`,
  `contact` → redact + `_safe` view.

> **Kendras** (`kendras`, `kendra_activation_criteria` [fwd]) — locality
> anchor hubs — are catalogued in cluster 13 (Saathi/field), where Kendra
> activation criteria live.

---

## Cluster 10 · Events (standalone gatherings) (3 tables)

#### `events` · EXISTS

Top-level meetups; optionally linked to either circle family.

- cols: `slug unique`, `title`, `locality_id FK (required)`, `venue`,
  `meeting_place_id FK (nullable)`, `starts_at`, `ends_at`, `host_id FK`,
  `cover` (storage triple), `linked_circle_type "action_circle|local_circle|null"`,
  `linked_circle_id uuid`, `online_url`, `description` (≤4000, preserved),
  `visibility "public|members_only"`,
  `format` (SevaMilan event type — free text + `tags(category='event_type')`
  so new types need no migration), `status "scheduled|cancelled|completed"`,
  `capacity int`.
- constraint: circle type+id both set or both null.
- rls: public-read where public; host/editorial write.

#### `event_rsvps` · EXISTS (`events_rsvps`; + attended_at)

- cols: `(event_id FK, profile_id FK) pk`,
  `status "going|interested|waitlisted|cancelled" default 'going'`, `rsvped_at`,
  `attended_at`. (Today's `events_rsvps` is presence-only; v2 adds status +
  waitlist + attendance now, so the known-coming RSVP states need no later
  ALTER.)
- rls: self / host / editorial.

#### `webinars` · NEW [fwd]

Online sessions (subtype-ish; separate for recording/captions/viewers).

- cols: `slug unique`, `title`, `title_translations jsonb`, `host_id FK`,
  `scheduled_at`, `locale`, `recording` (storage triple), `viewers_count`,
  `captions` (storage triple), `status`.
- rls: public-read; host/editorial write.

> **SevaThons** (`sevathons`, `sevathon_participants`, `sevathon_outputs`
> [fwd]) are catalogued in cluster 20 (Awards/SevaThons).

---

## Cluster 11 · Learning — SwaVikas (7 tables: 6 SwaVikas [fwd] + shared `certificates`; SevaYatra moved to cluster 10)

#### `SwaVikas_tracks` · NEW [fwd]

- cols: `slug unique`, `dimension "physical|financial|relational|inner|potential|ecological"`,
  `title` (+ i18n), `description_md`, `badge_kind` (FK-ish to credential
  enum, nullable), `status`, `free_until_enrolments int (default 1000)`.
- rls: public-read; editorial write.

#### `SwaVikas_modules` · NEW [fwd]

- cols: `track_id FK`, `ordinal`, `title` (+ i18n), `body_md`,
  `audio` (storage triple), `quiz_schema jsonb`, `est_minutes`,
  `is_voice_first bool`.
- rls: public-read; editorial write.

#### `SwaVikas_enrolments` · NEW [fwd]

- cols: `profile_id FK`, `track_id FK`, `tier "free|cohort|certification|mentor"`,
  `enrolled_at`, `payment_ref (Razorpay, nullable)`, `completed_at`.
- rls: owner + editorial.

#### `SwaVikas_completions` · NEW [fwd]

- cols: `enrolment_id FK`, `module_id FK`, `score numeric`, `completed_at`.
- rls: owner + editorial.

#### `SwaVikas_certifications` · NEW [fwd]

- cols: `profile_id FK`, `track_id FK`, `tier`,
  `authority_credential_id FK→authority_credentials`, `issued_at`,
  `expires_at` (3-yr), `assessment_notes`. (PDF via `certificates`.)
- rls: public-read (verify); editorial write.

#### `SwaVikas_mentor_pairings` · NEW [fwd]

- cols: `learner_profile_id FK`, `mentor_profile_id FK`, `track_id FK`,
  `started_at`, `sessions_completed int`, `ended_at`.
- rls: participants + editorial.

#### `certificates` · NEW (shared registry — Saathi + SwaVikas + future)

Uniform certificate registry (`kind`-discriminated, polymorphic subject).
Generalises today's offer-letter / completion-certificate columns on
`saathi_applications`.

- cols: `kind "saathi_fellowship|SwaVikas_certification|solution_steward|other"`,
  `subject_type "profile"`, `subject_id FK`, `source_type`, `source_id uuid`,
  `serial text unique` (e.g. `SP-YYYY-XXXXXX`), `pdf` (storage triple →
  documents/private), `pdf_sha256`, `verify_code text unique`, `issued_at`,
  `expires_at` (nullable; 3-yr for Solution Steward).
- idx: `verify_code`, `serial`, `(subject_type, subject_id)`.
- rls: public verify via `verify_code` (PII-free view); holder + editorial
  read full; service insert.

---

## Cluster 12 · SevaLeaders (2 tables)

#### `sevaleader_profiles` · NEW

Cached projection: a profile is a **SevaLeader** (an elevated SevaPremi) if it
authored ≥1 published solution_template, led ≥1 circle, or holds a domain
badge. Renamed from "Solver"; the Changeleader persona is unchanged.

- cols: `profile_id pk FK`, `sevaleader_kinds text[]` (expert|saathi|stakeholder|
  organisation|service_provider), `solutions_authored int`, `circles_led int`,
  `domains text[]`, `score numeric`, `formula_version int` (re-tuning the
  projection is a recompute, not a silent meaning change — added 22 May 2026,
  parity with `user_trust_metrics`), `last_computed_at`.
- rls: public-read; pg_cron write.

#### `sevaleader_availability` · NEW [fwd]

Opt-in availability sidecar (the only user-editable SevaLeader data).

- cols: `profile_id pk FK`, `available bool`, `rate_paise int`,
  `specialties text[]`, `notes`.
- rls: owner write; public-read where `available`.

---

## Cluster 13 · Saathi field network (11 tables)

#### `saathi_interest_signals` · EXISTS

Pre-application lightweight capture (PII).

- cols: `name` (pii), `phone` (pii), `email` (pii), `locality_text` (pii),
  `age`, `languages text[]`, `why_text`, `past_community_work_text`,
  3 boolean confirmations, `source "landing_page|kendra_event|referral|other"`,
  `utm_source`, `utm_campaign`, `user_id FK (soft link)`.
- rls: anon insert; editorial/self read. pii: add `redact_*` + `_safe` view.

#### `saathi_applications` · EXISTS

Full fellowship application + state machine (PII; append-only audit).

- cols: `applicant_user_id FK`, `source_signal_id FK`, `legal_full_name`
  (pii), `phone` (pii), `email` (pii), `date_of_birth` (pii),
  `aadhaar_last4` (pii), `aadhaar_full_encrypted bytea` (pgsodium — v2
  wires it), `aadhaar_card_image` (storage→private-evidence),
  `photo` (storage→user-uploads), `locality_text` (pii), `key_skills text[]`,
  `status "submitted|under_review|approved|rejected|withdrawn|completion_requested|completed|expired"`,
  `mentor_user_id FK`, `proposed/approved_duration_months`,
  `…_hours_per_week`, `offer_letter` (storage→documents) + `_sha256`,
  `completion_certificate` (storage→documents) + `_sha256`,
  `completion_certificate_id unique`, `hours_logged`.
- rls: self + `saathi_admin`; transitions via SECURITY DEFINER fns (EXISTS).
  pii: add `redact_*` + `saathi_applications_safe` view.

#### `saathi_assignments` · NEW (the Mandate axis — saathi-hierarchy.md)

Scope appointment (depends on `localities.layer`).

- cols: `profile_id FK`, `locality_id FK`, `scope_layer` (9-value),
  `role text` (derived label: Saathi|Kendra Anchor|Sub-Region Anchor|
  Regional Steward|State Council|…), `custody_kind "locality_steward|solution_steward|null"`,
  `solution_category_id FK (for solution_steward)`, `term daterange`,
  `endorsed_by FK`, `status "active|ended|revoked"`.
- rls: public-read (who-leads-where); editorial/forum write.

#### `seva_hours_ledger` · NEW (uniform time-contribution ledger — ALL SevaPremi)

- cols: `profile_id FK`, `kind "seva|saathi_fellowship|mission|event|youth"`,
  `hours_earned numeric`, `source_entity_type`, `source_entity_id`,
  `earned_at`, `verified_by FK`, `redemption_id (nullable)`,
  `status "pending|verified|redeemed"`.
- rls: owner + verifier/saathi_admin. Drives the Saathi Fellowship tier
  (10/30/100/250/500h, derived), **every SevaPremi's `seva_commitments`
  actuals**, and points earn.

#### `saathi_cohorts` · NEW [fwd]

- cols: `cohort_number`, `started_at`, `completed_at`, `locality_focus FK`.
- rls: public-read; saathi_admin write.

#### `saathi_cohort_members` · NEW [fwd]

- cols: `(cohort_id FK, profile_id FK) pk`,
  `recruited_by_saathi_id FK (nullable)`, `status`, `joined_at`,
  `completed_at`.
- rls: self + saathi_admin.

#### `saathi_care_pods` · NEW [fwd]

- cols: `facilitator_id FK`, `name`, `created_at`.
- rls: pod members + saathi_admin.

#### `saathi_care_checkins` · NEW [fwd]

- cols: `pod_id FK`, `checkin_at`, `notes_md` (pii-sensitive), `mood`.
- rls: pod members + saathi_admin only.

#### `saathi_sabbaticals` · NEW [fwd]

- cols: `saathi_profile_id FK`, `started_at`, `ended_at`, `buddy_profile_id FK`.
- rls: self + saathi_admin.

#### `governance_bodies` + `governance_body_members` · NEW [fwd] (uniform registry)

Forum / council / elders / youth-cohort — one shape.

- `governance_bodies`: `kind "local_leaders_forum|state_council|macro_region_council|national_wisdom_circle|founding_elders|youth_cohort|global_advisory_circle"`,
  `scope_layer (nullable)`, `scope_locality_id (nullable)`, `name`,
  `charter_version_id FK (nullable)`.
- `governance_body_members`: `(body_id FK, profile_id FK) pk`, `seat_role`,
  `joined_at`, `term_ends_at`, `voting_weight numeric`, `endorsed_by_count`.
- rls: public-read (transparency); editorial/elders write.

#### `kendras` + `kendra_activation_criteria` · NEW [fwd]

Locality anchor hubs (**SevaKendra** — at Area-Cluster / District / State).

- `kendras`: `slug`, `locality_id FK`, `layer "area_cluster|district|state"`,
  `name`, `is_virtual bool`,
  `is_physical bool`, `activated_at`, `host_org_name`, `steward_profile_id FK`,
  `status`.
- `kendra_activation_criteria`: `kendra_id FK`, `criteria_kind`, `met_at`,
  `evidence` (storage triple).
- rls: public-read; saathi_admin/editorial write.

#### `youth_payouts` · NEW [fwd] (PII; non-custody — records payouts)

- cols: `profile_id FK`, `source_kind`, `amount_paise`, `paid_at`,
  `parental_consent_receipt_id FK→consent_receipts`, `pan_last4` (pii,
  pgsodium for full), `tds_deducted_paise`.
- rls: self + finance-editorial. pii: encrypted pan; `_safe` view.

---

## Cluster 14 · Help, feedback & support (7 tables)

#### `help_articles` · EXISTS

- cols: `(slug, locale) pk`, `title`, `summary_md (≤240)`, `body_md`,
  `persona_tags text[]`, `related_slugs text[]`, `video_url`,
  `published_at`, `updated_by FK`.
- idx: GIN FTS on body; GIN `persona_tags`.
- rls: public-read where `published_at ≤ now()`; editorial write.

#### `feature_requests` · EXISTS

- cols: `title`, `body`, `locale`, `requester_id FK`,
  `status "new|triaged|planned|shipped|declined"`, `vote_count`,
  `owner_user_id FK`, `category`, `related_personas text[]`.
- rls: public-read; requester insert; editorial status/owner.

#### `feature_request_votes` · EXISTS

- cols: `(feature_request_id FK, user_id FK) pk`. (One vote/user; trigger
  maintains `vote_count`.)
- rls: public-read; self write.

#### `feature_request_comments` · EXISTS

- cols: `feature_request_id FK`, `author_id FK`, `body`,
  `moderation_state "visible|hidden|removed"` (unified with global enum).
- rls: read where visible; author insert; editorial moderate.

#### `accessibility_concerns` · NEW [fwd]

- cols: `reporter_id FK`, `route_url`, `description`, `severity`,
  `status "open|ack|resolved"`, `editorial_response_md`, `reported_at`,
  `resolved_at`.
- rls: reporter + editorial.

#### `support_tickets` · NEW

Unified support / complaint / grievance ticket. **Distinct from `flags`**
(fast, weighted, per-content report — flow 8), **`mediation_cases`**
(heavy inter-party dispute), and **`feature_requests`** (product asks). Also
the DPDP grievance-redressal + data-subject-request channel.

- cols: `requester_id FK`,
  `kind "support|account|payment|conduct|content|data_request|safety|other"`,
  `subject`, `body_md`,
  `subject_entity_type (nullable: content|profile|action_circle|local_circle|event|stakeholder)`,
  `subject_entity_id (nullable)`, `against_profile_id FK (nullable; conduct)`,
  `status "open|triaged|in_progress|awaiting_user|resolved|closed"`,
  `priority "low|normal|high|urgent"`, `assigned_to FK (nullable; support/editorial)`,
  `sla_due_at`, `resolution_md`, `resolved_at`, `channel "web|email|phone"`,
  `locale`.
- idx: `(requester_id)`, `(status, assigned_to)`,
  `(subject_entity_type, subject_entity_id)`.
- rls: requester + support/editorial read; requester insert; support/editorial
  triage/assign/resolve. **Not public.**
- pii: `body_md` may carry PII; `against_profile_id` sensitive; `data_request`
  kind = DPDP data-subject request. Audited on conduct/safety/data_request
  transitions.

#### `support_ticket_messages` · NEW

Threaded replies on a ticket (requester ↔ support) + internal notes.

- cols: `ticket_id FK`, `author_id FK`, `author_role "requester|support"`,
  `body_md`, `attachment` (storage triple → private-evidence, nullable),
  `internal bool` (internal note — hidden from the requester).
- idx: `(ticket_id, created_at)`.
- rls: requester reads **non-internal** messages on their own ticket + writes
  replies; support/editorial read/write all (incl. `internal`).
- pii: `body_md` user-authored (PII register); `attachment` private.

---

## Cluster 15 · Crisis (2 tables)

#### `crisis_events` · EXISTS

Crisis Mode landing pages (declared, never deleted; auto-expire via cron).

- cols: `slug unique`, `title_i18n jsonb`, `body_md_i18n jsonb`,
  `helplines_jsonb jsonb`, `kind "mental_health|public_health|child_safety|environmental_disaster|women_safety|other"`,
  `locality_id FK`, `severity`, `on_shift_editor_id`, `declared_by`,
  `declared_at`, `verified_at`, `off_ramp_at`, `closed_at`,
  `abuse_review_status`.
- rls: public-read; editorial write. Audited on declare/close.
- note: keeps `*_i18n jsonb` (editorial-controlled, not UGC) rather than a
  sidecar — acceptable for this single editorial table.

#### `crisis_helplines` · NEW [fwd] (evergreen directory; today inline jsonb)

- cols: `slug`, `name`, `phone`, `kind`, `locality_id FK (nullable=national)`,
  `hours`, `languages text[]`, `verified_at`.
- rls: public-read; editorial write.

---

## Cluster 16 · Mediation / Care (1 table)

#### `mediation_cases` · NEW [fwd] (PII; editorial-only)

Three-tier dispute resolution.

- cols: `tier "peer|editorial|elders"`, `locality_id FK`, `mediator_id FK`,
  `initiated_at`, `status "open|in_mediation|resolved|escalated|closed"`,
  `outcome_summary_md`, `platform_status_changes jsonb`, `resolved_at`,
  `sla_due_at`.
- rls: parties (via `mediation_case_parties`) + editorial/elders only; no
  public read.

#### `mediation_case_parties` · NEW [fwd] (replaces `parties_ids[]`)

Per-party rows so each party can FK, RLS, audit, and carry consent.

- cols: `(case_id FK, profile_id FK) pk`,
  `role "complainant|respondent|witness"`, `visibility "named|anonymised"`,
  `consent_state "pending|granted|withdrawn"`, `added_at`.
- rls: the party's own row + editorial/elders; no public read.

---

## Cluster 17 · Monetization & memberships — non-custody (8 tables)

#### `membership_tiers` · NEW (data-model.md)

- cols: `slug unique`, `name`, `stakeholder_kind`, `price_paise`,
  `billing_period "month|year|lifetime|one_time"`,
  `cadence "free|monthly|annual"`, `features jsonb`, `is_active bool`. (Seeds
  ₹365 State Pass, digest tiers, SwaVikas tiers, Patron tiers; add-ons via
  `membership_addons`.)
- rls: public-read; super_admin write.

#### `wallets` · NEW (Seva-points wallet — non-monetary)

- cols: `profile_id pk FK`, `points_balance bigint`, `lifetime_points bigint`.
  **Points only — non-monetary, non-cashable** (no held user money → no PPI;
  D1, 21 May 2026). Money stays in `transactions` (SevaPremi's own membership
  revenue) and `donation_referrals` (non-custodial).
- rls: owner read; **service / stored-proc write** (earn/spend).

#### `points_ledger` · NEW (append-only points entries)

- cols: `profile_id FK`, `delta int`, `kind "earned|spent|adjusted|expired"`,
  `source_type`, `source_id`, `reason`. Earn = verified seva hours / event
  attendance / single-level referral / content contribution; spend = a
  membership add-on or SevaShop **discount** / recognition (never cash-out).
  Earn/spend rates in `system_config`.
- rls: owner read; service insert; no update/delete.

#### `transactions` · NEW (immutable; membership revenue only)

- cols: `profile_id FK`, `tier_id FK (nullable)`, `amount_paise`, `currency`,
  `kind "membership|subscription|sponsorship|refund"`,
  `status "pending|succeeded|failed|refunded"`, `external_ref` (Razorpay),
  `metadata jsonb`. INSERT-only.
- rls: owner + platform admin; service insert.

#### `subscriptions` · NEW

- cols: `profile_id FK (or org)`, `tier_id FK`, `status`,
  `current_period_end`, `cancel_at_period_end bool`, `external_ref`
  (Razorpay subscription id).
- rls: owner + platform admin.

#### `entitlements` · NEW [fwd]

- cols: `profile_id FK (or org)`, `key`, `granted_via "tier|grant|trial"`,
  `granted_at`, `expires_at`.
- rls: owner + platform admin.

#### `sponsorships` · NEW [fwd]

- cols: `entity_type "action_circle|content"`, `entity_id`,
  `sponsor_org_id FK`, `tier`, `amount_paise`, `starts_on`, `ends_on`,
  `disclosure_text`.
- rls: public-read (disclosure); platform admin write.

#### `donation_referrals` · NEW (record, never hold)

- cols: `entity_type "content|action_circle" (nullable)`, `entity_id`,
  `ngo_id FK→stakeholders` (E1 — was organizations), `donor_profile_id FK (nullable=anon)`,
  `amount_paise (nullable=reported later)`, `currency`,
  `status "initiated|confirmed|failed|unknown"`, `external_ref` (NGO-side),
  `reported_by "ngo|partner|user|none"`, `occurred_at`.
- rls: donor + platform admin + circle leader read; service write.

#### `webhook_events` · NEW (uniform idempotency)

- cols: `source "razorpay|bhashini|ngo_partner|msg91|resend"` (R5: NGO/partner
  donation confirmations + MSG91 OTP / Resend email receipts pre-added
  22 May 2026), `event_id text`, `payload jsonb`,
  `processed_at`, `idempotency_status`. unique `(source, event_id)`.
- rls: service only.

---

## Cluster 18 · Commerce & government (forward) (15 tables, all [fwd])

### Commerce — SevaShop / Digest / Patrons / Grants

- **`sevashop_listings`** — `slug`, `seller_org_id FK`, `title`,
  `description_md`, `price_paise`, `kind "product|service"`, `locality_id FK`,
  `authentic_circular_badge bool`, `status`. cover via `media`. rls:
  public-read where active; seller/editorial write.
- **`sevashop_orders`** — `listing_id FK`, `buyer_id FK`, `qty`,
  `total_paise`, `shipping_address_encrypted bytea` (pgsodium, PII — physical
  goods), `seller_payee_ref` (seller's own payout account — funds
  settle **seller-direct**), `provider_payment_ref` (Razorpay order/link id on
  the seller's account), `settlement_status`, `status`, `delivery_confirmed_at`,
  `refund_at`. **Non-custodial invariant: the platform is never
  beneficiary/escrow** — these rows _record_ a buyer↔seller transaction
  settled on the seller's provider account (like `donation_referrals`). rls:
  buyer + seller + platform admin.
- **`digest_issues`** — `locality_id FK`, `issue_date`, `body_md`,
  `published_at`, `editorial_user_id`. rls: subscribers/public per tier.
- **`patrons`** — `profile_id FK (or org)`, `tier`, `annual_fee_paise`,
  `started_at`, `expires_at`, `status`. rls: self + platform admin.
- **`patron_subscriptions`** — `patron_id FK`, `razorpay_subscription_id`,
  `period_start`, `period_end`. rls: self + platform admin. (25% patron
  concentration cap enforced via a materialised view + trigger guard.)
- **`solution_template_royalties`** — `solution_content_id FK`,
  `recipient_user_id FK`, `share_pct numeric`, `role_kind`. **No downstream
  recipient column (anti-MLM — [decisions C5](decisions.md)).** rls:
  recipient + platform admin.
- **`grant_applications`** / **`grant_awards`** / **`grant_reports`** —
  inbound philanthropic grants to SevaPremi (charter-reviewed). rls:
  editorial/finance.

### Government — P-P-N-C overlay on `missions` (E5 — attaches to the Mission, not each circle)

- **`mission_governance`** (← `action_circle_governance`) — `mission_id pk FK→missions`,
  `ppnc_enabled bool`, `government_cap_pct_soft`, `government_cap_pct_hard`. rls:
  public-read; editorial write.
- **`ppnc_participation`** — `mission_id FK→missions`,
  `kind "private|public|ngo|community"`, `participant_id`,
  `contribution_value_paise`, `contribution_kind`, `valued_method`,
  `recorded_at`. rls: public-read (ledger); leader/editorial write.
- **`government_cap_log`** — `mission_id FK→missions`, `snapshot_date`, `running_pct`,
  `threshold_breached bool`, `action_taken`. rls: public-read; pg_cron write.
- **`ppnc_exits`** — `mission_id FK→missions`, `participant_id`, `kind`, `reason`,
  `exited_at`. rls: public-read; leader write.
- **`og_dataset_references`** — `mission_id FK→missions`, `source_url`, `dataset_name`,
  `version`, `retrieved_at`, `license`. rls: public-read.
- **`government_collaboration_log`** — `kind`, `body_name`,
  `mou` (storage→documents), `signed_at`, `charter_review_status`,
  `public_disclosure` (storage). rls: public-read; editorial write.
- **`election_window_blackouts`** — `state_code`, `mcc_start`, `mcc_end`,
  `source_url`. rls: public-read; editorial write. (Blocks mission launches
  during Model Code of Conduct windows — enforced in app + trigger.)

---

## Cluster 19 · Media / voice & editorial pipeline (forward) (13 tables, all [fwd])

### Voice intake

- **`conversations`** — `profile_id FK`, `opened_at`, `last_turn_at`,
  `closed_at`, `locale`, `entry_surface`. rls: owner + editorial.
- **`utterances`** — `conversation_id FK`, `turn_ordinal`, `actor_kind`,
  `modality`, audio (storage→ai-artifacts/private), `locale_detected`,
  `raw_text`, `transcript_text`, `asr_provider`, `asr_confidence`. rls:
  owner + editorial. pii-sensitive.
- **`intents`** — `utterance_id FK`, `conversation_id FK`,
  `intent` (closed enum 7 + UNKNOWN), `confidence`, `slots_jsonb`,
  `clarifier_text`, `model`, `prompt_version`, `latency_ms`, `cost_usd`.
  rls: owner + editorial.

### Solution-run executor (binds agents → human-accept)

- **`solution_runs`** — `solution_content_id FK`, `template_version`,
  `circle_id FK`, `started_by FK`, `status`, `inputs_jsonb`, `summary_md`,
  `max_cost_usd`. rls: circle members + editorial.
- **`solution_run_steps`** — `run_id FK`, `template_step_id FK`, `status`,
  `agent_output_suggestion_id FK→ai_suggestions`, `human_accepted_by FK`,
  `human_accepted_at`, `rejection_reason`, `retries`. rls: circle members.
- **`solution_run_step_assignments`** — `run_step_id FK`, `assignee_kind`,
  `assignee_ref`, `assigned_by`, `assigned_at`. rls: circle members.

### Editorial / Slow News / Compass / Charter

- **`editorial_drafts`** — `inbox_id FK→editorial_inbox`, `author_id FK`,
  `body_md`, `charter_classifier_status`. rls: editorial.
- **`charter_classifier_blocks`** — `draft_id FK`, `flagged_at`,
  `reason_code`, `reviewed_by`, `reviewed_at`. rls: editorial.
- **`slow_news_exceptions`** — `story_content_id FK`, `exception_kind`,
  `declared_at`, `justification_md`, `review_outcome`. rls: editorial.
- **`social_publishes`** — `draft_id FK`, `channel`, `published_at`,
  `external_id`, `engagement_jsonb`. rls: editorial.
- **`compass_corpus_items`** — `kind`, `title`, `author`, `work_title`,
  `primary_source_url`, `era`, `region`, `regional_voice_tags text[]`,
  `citation_method`, `audit_status`. rls: public-read; editorial write.
- **`compass_outputs`** — `query`, `corpus_items_used uuid[]`, `response_md`,
  `model`, `created_at`. rls: editorial. **`compass_audits`** —
  `output_id FK`, `auditor_name`, `audit_date`, `failure_kind`, `notes`.
- **`charter_versions`** — `version`, `body_md`, `published_at`,
  `amendment_proposal_id`, `ratified_by_elders_at`,
  `ratified_by_youth_cohort_at`, `public_consultation_started/ended_at`.
  rls: public-read; elders write.

---

## Cluster 20 · Awards / SevaThons (forward) (9 tables, all [fwd])

- **`awards`** — `category` (closed enum, 8), `year`, `winner_user_id FK`,
  `peer_review_summary` (storage), `micro_grant_paise`,
  `public_ledger` (storage), `nominated_count`, `decided_at`. rls:
  public-read (ledger); editorial/peer-reviewers write.
- **`awards_nominations`** — `award_id FK`, `nominee_user_id FK`,
  `nominator_user_id FK`, `ai_case_suggestion_id FK→ai_suggestions`,
  `submitted_at`, `peer_review_status`. rls: public-read; auth nominate.
- **`awards_peer_reviews`** — `nomination_id FK`, `reviewer_user_id FK`,
  `reviewer_seat "elders|llf|beneficiary_voice|youth"`, `vote`,
  `reasoning_md`, `voted_at`. rls: public-read (transparency); reviewer write.
- **`awards_anomaly_findings`** — `nomination_id FK`, `anomaly_kind`,
  `detected_at`, `reviewer_notes`. rls: editorial.
- **`micro_grants`** — `award_id FK`, `recipient_user_id FK`, `amount_paise`,
  `next_mission_proposal_md`, `disbursed_at`, `payment_ref`. rls: recipient
  - finance.
- **`sevathons`** — `event_id FK`, `format`, `host_locality_id FK`, `theme`,
  `declared_at`, `problem_link_id FK→content`, `stakeholder_slots jsonb`,
  `status`. rls: public-read; host/editorial.
- **`sevathon_participants`** — `(sevathon_id FK, profile_id FK) pk`,
  `role`, `joined_at`. rls: self + host.
- **`sevathon_outputs`** — `sevathon_id FK`,
  `output_kind "template|mission|retrospective"`, `ref_id`,
  `retrospective_md`. rls: public-read.
- **`summits`** · NEW [fwd] — annual flagship in-person gathering (the SevaMilan
  apex / annual summit). `slug unique`, `title`, `year int`,
  `host_locality_id FK`, `theme`, `starts_on`, `ends_on`,
  `event_id uuid` (nullable; app-link to an events row), `status`. Cover/media
  via the polymorphic `media` table (`entity_type='event'` or a dedicated row).
  rls: public-read; host/editorial write. _(Catalog entry added 22 May 2026 —
  was referenced in freeze-checklist cl.6, migration-map 3b, and rls-matrix but
  previously undefined.)_

---

## Cluster 21 · AI & observability (6 tables)

#### `ai_suggestions` · EXISTS (extended)

Human-accept queue for every agentic write. **No authenticated INSERT.**

- cols: `surface`, `kind text` (→ `ai_suggestion_kinds.slug`; **lookup /
  soft-allowlist, not a CHECK** — D1 resolved 22 May 2026, so a new AI surface
  is a seeded row, never an ALTER; type-safety stays at the write path via Zod +
  the allowlist, and `ai_suggestions` is service-only insert anyway),
  `payload_jsonb`, `source_entity_type`,
  `source_entity_id`, `intent_id uuid`, `conversation_id uuid`,
  `run_step_id uuid` (app-validated; **no DB FK ever** — keeps the freeze
  exception-free), `status "pending|accepted|rejected|expired"`,
  `model`, `cost_usd`, `decided_by FK`, `decided_at`, `decision_note`.
- rls: editorial read/update; **service-only insert** (hard rule 3).
- **D1 RESOLVED (founder ruling 22 May 2026): `kind` is a lookup table**, not a
  frozen enum. It is the highest-velocity discriminator in the schema, so a new
  AI surface is now an INSERT into `ai_suggestion_kinds` (data, freeze-class C),
  never a CHECK edit. See `ai_suggestion_kinds` below + [freeze-review §D1](freeze-review.md).

#### `ai_suggestion_kinds` · NEW (D1 lookup — replaces the frozen `kind` enum)

Seeded allowlist of AI-suggestion discriminators; a new surface is a new row.

- cols: `slug pk`, `label`, `description`, `default_surface`,
  `pii_class "none|may-contain"`, `active bool`, `sort int`.
- seed (~23, extensible by row): `inferred_problem`, `template_screen`,
  `endorsement_anomaly_flag`, `distress_signal`, `charter_violation_flag`,
  `slogan_proposal`, `webinar_topic_proposal`, `social_post_draft`,
  `digest_draft`, `sevathon_match_proposal`, `voice_intake_draft`,
  `award_nomination_proposal`, `story_script_draft`, `boardgame_scenario_draft`,
  `training_module_draft`, `compass_tension_draft`, `ai_pattern_finding`,
  `moderation_flag`, `grievance_triage`, `scheme_match`, `grant_screening`,
  `mediation_suggest`, `claim_verification`.
- idx: `(active, sort)`.
- rls: authenticated read; super_admin/editorial write. New surface = INSERT a
  row (no migration).

#### `editorial_inbox` · EXISTS

Per-reviewer assignment on top of `ai_suggestions`.

- cols: `ai_suggestion_id FK`, `assigned_to FK`, `assigned_at`,
  `decision "accept|reject|escalate|need_info|null"`, `decision_note`,
  `decided_at`. unique `(ai_suggestion_id, assigned_to)`.
- rls: editorial. (View `editorial_inbox_metrics_30d` carried forward.)

#### `ai_interactions` · EXISTS

One row per LLM call (telemetry; never double-logged to audit).

- cols: `surface`, `model`, `input_tokens`, `output_tokens`, `cost_usd`,
  `latency_ms`, `source_entity_type`, `source_entity_id`,
  `conversation_id uuid`, `intent_id uuid`, `run_step_id uuid` (no DB FK;
  app-validated), `actor_id`.
- partition: **PARTITION BY RANGE (created_at) monthly; archive >12 mo** (R3 fix
  22 May 2026 — append-only, highest write volume of any table; created
  partitioned **at freeze** because converting a populated table later is a
  banned migration).
- rls: editorial read; service insert.

#### `embeddings` · NEW (pgvector — [decisions A7](decisions.md))

- cols: `subject_type "content|tag|profile|action_circle"` (R5 fix 22 May 2026 —
  `action_circle` pre-added so "similar missions" lands additively), `subject_id`, `model`,
  `dim int default 768`, `vector vector(768)`, `content_hash`. unique
  `(subject_type, subject_id, model)`. **Dimension frozen at 768** (E5-base);
  a different-dim model = a new additive `embeddings_<dim>` table, never an
  ALTER.
- idx: **HNSW** `(vector vector_cosine_ops)` from day 1, plus **per-`subject_type`
  partial indexes** so each feed path hits a focused index. EXPLAIN target:
  index scan, never a seq-scan over vectors.
- rls: editorial read; service write (generation via `ai_suggestions`).

#### `audit_log` · EXISTS (partitioned)

Trust-relevant state changes only; append-only.

- cols: `entity_type`, `entity_id`, `event`, `actor_id`, `payload_jsonb`,
  `created_at`. PARTITION BY RANGE (created_at) monthly; archive >12 mo.
- idx: `(entity_type, entity_id, created_at)`.
- rls: editorial read; **service/trigger insert only**; no update/delete.

---

## Cluster 22 · Config & system (9 tables)

- **`system_config`** · NEW — `key pk`, `value jsonb`, `scope`. Catch-all
  runtime config (No-AI-Cadence flags, feature toggles not in PostHog).
  rls: authenticated read; super_admin write.
- **`system_thresholds`** · EXISTS — `key`, `scope_locality_id`,
  `scope_category_id FK`, `value`. 4-priority lookup; sensitive-category
  guard trigger. rls: authenticated read; super_admin/limits_admin write.
- **`rate_limit_policies`** · EXISTS — `(tier, action)` → `limit_value`,
  `window_sec`. rls: authenticated read; super_admin write.
- **`rate_limit_counters`** · EXISTS — `(subject_key, action, window_start)
pk`, IP-bucketed. rls: **service only** (zero policies).
- **`stage_slas`** · NEW — `(problem_type, stage) pk`, `sla_days (nullable)`.
  rls: authenticated read; editorial write. ([decisions B4](decisions.md).)
- **`cta_overrides`** · NEW [fwd] — `scope "locality|experiment"`,
  `scope_value`, `entity_type`, `persona`, `cta_json jsonb`, `active bool`.
  rls: authenticated read; editorial write. ([decisions A6](decisions.md).)
- **`ai_cost_limits`** · NEW [fwd] — `surface`, `daily_cap_usd`,
  `monthly_cap_usd`, `override_by`, `override_until`. rls: editorial.
- **`seed_runs`** · EXISTS — `seed_name pk`, `ran_at`, `ran_by`, `row_count`.
  rls: super_admin. (Manifest per CLAUDE.md seed convention.)
- **`no_ai_cadence_log`** · NEW [fwd] — `run_at`, `surfaces_paused text[]`,
  `manual_volume_handled`, `lessons_learned_md`. rls: editorial.

---

## Cluster 23 · v2.1 additions (terminology pivot + new subsystems)

> Added 21 May 2026 per [`db-v2.1-pivot-delta`](../../.claude/plans/db-v2.1-pivot-delta.md).
> Renames applied in place (solver→sevaleader, marketplace→sevashop,
> academy→SwaVikas; **Vastra dropped**). Wallet is **points-only** (no PPI).
> All reward features are **single-level** (anti-MLM).

#### `seva_commitments` · NEW (cluster 1) — pledge time + money

- cols: `profile_id FK`, `target_hours_per_month numeric` (e.g. ~25),
  `target_money_paise bigint` _or_ `target_money_pct numeric` (e.g. ~5% of
  monthly expenses), `period_start`, `period_end`,
  `status "active|paused|ended"`. Actuals roll up from `seva_hours_ledger`
  (hours) + `transactions`/`donation_referrals` (money).
- rls: owner; public progress opt-in.

#### `claims` · NEW (cluster 1/2) — claim scraped/seeded entities

- cols: `claimable_type "profile|organization|stakeholder|sevaleader"`,
  `claimable_id`, `claimant_id FK`, `evidence` (storage triple),
  `status "open|approved|rejected"`, `reviewed_by`, `reviewed_at`. On approve →
  sets the target's `claimed_by`/`claimed_at` and transfers edit rights.
- rls: claimant + editorial; target read-only-by-others until claimed.
  (Claimable rows carry `is_placeholder`/`claimed_by`/`claimed_at` — see
  `profiles`; same flags on `organizations`/`stakeholders`/`sevaleader_profiles`.)

#### `content_providers` · NEW [fwd] (cluster 11) — SwaVikas collaborators

- cols: `party_id FK→stakeholders (or profile)` (E1 — was org_id), `name`, `status`,
  `default_revenue_share_pct numeric`, `agreement` (storage→documents).
  `SwaVikas_tracks.provider_id` references it.
- rls: public-read; editorial/provider write.

#### `revenue_share_agreements` + `partner_payouts` · NEW [fwd] (cluster 18) — single-level

- `revenue_share_agreements`: `subject_type "SwaVikas_track|webinar|sevashop_listing|event"`,
  `subject_id`, `party_id FK`, `role "provider|host|speaker|seller|sevaleader"`,
  `share_pct numeric`. **No downstream-recipient column (anti-MLM).**
- `partner_payouts`: `party_id FK`, `agreement_id FK (nullable)`, `period`,
  `amount_paise`, `status "due|paid"`, `external_ref`, `paid_at`.
  (Non-custodial: SevaPremi pays partners from its own revenue.)
- rls: party + finance-editorial.

#### `promo_codes` + `promo_code_redemptions` · NEW [fwd] (cluster 18)

- `promo_codes`: `code unique`, `owner_party_id FK` (host/speaker/affiliate),
  `kind "signup|discount|reward"`, `reward_jsonb` (single-level config),
  `valid_from`, `valid_to`, `max_uses`, `uses int`, `status`.
- `promo_code_redemptions`: `code_id FK`, `redeemer_profile_id FK`,
  `context_type/_id`, `rewarded_party_id FK`, `redeemed_at`. (A webinar host's
  code → attendee signup credits the host — direct only.)
- rls: owner-party + editorial; redemptions service-written.

#### `affiliates` + `affiliate_referrals` · NEW [fwd] (cluster 18) — single-level

- `affiliates`: `party_id FK`, `status`, `reward_jsonb`, `joined_at`.
- `affiliate_referrals`: `affiliate_id FK`, `referred_profile_id FK`,
  `event "signup|membership|order"`, `reward_points int`/`reward_paise`,
  `occurred_at`. **Single-level — no chains (anti-MLM); ties into
  `share_attributions`.**
- rls: affiliate + editorial; service-written.

#### `promotions` · NEW [fwd] (cluster 22) — internal ads / cross-promotion

- cols: `surface "home|feed|locality|content|event|shop"`, `slot`,
  `promoted_type`, `promoted_id`, `audience_jsonb` (persona/locality target),
  `starts_at`, `ends_at`, `priority`, `sponsor_org_id (nullable)`, `status`.
  Generalises `content_features`.
- rls: public-read (what's shown); editorial/limits_admin write.

#### `membership_addons` · NEW (cluster 17) — free/discounted member perks

- cols: `slug`, `name`, `benefit_type`, `eligible_tier_id FK (nullable=all)`,
  `free_for_members bool`, `discount_pct numeric`, `entitlement_key`. Realised
  as `entitlements` rows on grant/purchase.
- rls: public-read; super_admin write.

#### `yatras` + `yatra_participants` · NEW [fwd] (cluster 10) — SevaYatra journeys

- `yatras`: `slug unique`, `title`, `theme`, `locality_id FK`, `itinerary_md`,
  `starts_on`, `ends_on`, `host_id FK`, `cover` (storage triple), `capacity`,
  `status`. (Meet-&-bond travel; sibling of SevaMilan `events`, moved out of
  Learning.)
- `yatra_participants`: `(yatra_id FK, profile_id FK) pk`,
  `status "registered|waitlisted|attended|cancelled"`, `registered_at`.
- rls: public-read where public; host/editorial write; self-register.

---

## Summary

| Cluster              | Tables                     | New?                                                    |
| -------------------- | -------------------------- | ------------------------------------------------------- |
| 0 Extensions/objects | (0 tables; fns + accounts) | mixed                                                   |
| 1 Identity & prefs   | 11                         | 3 exist, 8 new (2 fwd) — organizations merged → cl.7    |
| 2 Authority & trust  | 5                          | 1 rename, 4 new (1 fwd)                                 |
| 3 Location           | 7                          | 1 exists, 6 new (3 fwd)                                 |
| 4 Content core       | 13                         | 7 exist/rename, 6 new (3 fwd)                           |
| 5 Attachments        | 9                          | 8 generalise post\_\* + `referral_clickthroughs` rename |
| 6 Taxonomy           | 6                          | 2 exist, 4 new (+ `categories_i18n`)                    |
| 7 Stakeholders       | 5                          | absorbs organizations; + `office_holders` [fwd]         |
| 8 Action circles     | 10                         | all new (1 fwd)                                         |
| 9 Local circles      | 5                          | all new                                                 |
| 10 Events            | 3                          | 2 exist, 1 new fwd                                      |
| 11 Learning          | 7                          | 6 SwaVikas fwd + `certificates` now                     |
| 12 SevaLeaders       | 2                          | new (1 fwd)                                             |
| 13 Saathi            | 11                         | 2 exist, 9 new (7 fwd)                                  |
| 14 Help/support      | 7                          | 4 exist, 3 new (1 fwd)                                  |
| 15 Crisis            | 2                          | 1 exists, 1 new fwd                                     |
| 16 Mediation         | 2                          | new fwd (+ `mediation_case_parties`)                    |
| 17 Money             | 8                          | 1 generalise, 7 new                                     |
| 18 Commerce/gov      | 12                         | all new fwd (Vastra dropped)                            |
| 19 Media/voice       | 13                         | all new fwd                                             |
| 20 Awards/sevathons  | 9                          | all new fwd (+ `summits`)                               |
| 21 AI & obs          | 6                          | 3 exist, 3 new (+ `ai_suggestion_kinds`, D1)            |
| 22 Config            | 9                          | 4 exist, 5 new (2 fwd)                                  |
| 23 v2.1 additions    | 13                         | new (most fwd) + `points_ledger` in 17                  |
| **Total**            | **~134**                   | ~43 carry forward, ~91 new (~51 fwd)                    |

> **Counts are approximate (note the `~`).** Per-cluster rows count catalog
> _entries_ (a combined `####` like `share_events` + `share_attributions` is one
> entry, two tables), so they don't sum cleanly to the total. The
> **authoritative create-now vs on-ship split is
> [migration-map](migration-map.md) Part 3 (3a create-now · 3b on-ship · 3c
> cluster-23)** — reconciled 22 May 2026 when cluster 23 was added to Part 3
> (the prior source of the 88-vs-75 drift). `summits`, `categories_i18n`, and
> the `referral_clickthroughs` catalog entry were added the same day.

The ~51 `[fwd]` tables are what _buys the freeze_: every 12-month roadmap
feature has a home without altering an existing table. Per the **core-freeze**
decision (21 May 2026), each `[fwd]` table is created additively when its
feature ships; the create-now tables (see [migration-map](migration-map.md)
Part 3a + 3c) land in the cutover. The catalog shows _key_ columns;
the exhaustive column ledger is [migration-map](migration-map.md) Part 2b.
