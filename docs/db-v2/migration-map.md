# SevaPremi v2 database — migration map

> **Status:** DRAFT blueprint — awaiting founder approval. No SQL until
> approved. · **Date:** 21 May 2026
>
> Maps today's **43 shipped tables** → v2. Proves nothing is silently lost.
> Records the **core-freeze** decision (21 May 2026): create existing +
> near-term tables now; create isolated forward-domain tables additively
> when their feature ships (an additive new table with no FK change to an
> existing table does not break the freeze). Companion to
> [tables](tables.md), [decisions](decisions.md).

Fate legend: `KEEP` (carry forward, maybe extended) · `RENAME→x` ·
`GENERALISE→x` (becomes a polymorphic/uniform table) · `MERGE→x` (folded
into another table) · `DROP` (with justification). Timing legend:
`[now]` create at freeze · `[on-ship: <feature>]` create additively later.

---

## Part 1 — every existing table accounted for (43/43)

| #   | Today                           | Fate              | v2 home                                | Timing | Notes                                                                                                                                                                                             |
| --- | ------------------------------- | ----------------- | -------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `profiles`                      | KEEP (extend)     | `profiles`                             | now    | + `is_under_18`, `guardian_id`, `identity_suppressed`, `kind`; `avatar_url`→avatar triple                                                                                                         |
| 2   | `moderator_roles`               | RENAME            | `platform_roles`                       | now    | same shape; role enum keeps `saathi_admin`, `verifier`, `limits_admin`                                                                                                                            |
| 3   | `localities`                    | KEEP (extend)     | `localities`                           | now    | `type`→`layer` (remap); +`path`, `canonical_url_path`, `lgd_code`, `aliases`, `pincodes`, `center`/`boundary` geography, `osm_admin_level`, `archetype`, `is_emergent_site`; `lat`/`lng`→`center` |
| 4   | `posts`                         | RENAME            | `content`                              | now    | +`news` type; +`category_id`, `current_stage`, `stage_entered_at`, `canonical_content_id`, `static_og` triple, `geo_blocked_in`, `tags_cache`                                                     |
| 5   | `post_i18n`                     | RENAME            | `content_i18n`                         | now    | +`summary_md`, `source`                                                                                                                                                                           |
| 6   | `post_media`                    | GENERALISE        | `media`                                | now    | polymorphic; `storage_path`→file triple                                                                                                                                                           |
| 7   | `problem_details`               | KEEP              | `problem_details`                      | now    | `category`→`content.category_id`; +`beneficiary_count`                                                                                                                                            |
| 8   | `idea_details`                  | KEEP              | `idea_details`                         | now    | unchanged                                                                                                                                                                                         |
| 9   | `inspiration_details`           | KEEP (rename col) | `inspiration_details`                  | now    | `verification_status`→`workflow_state` (unified)                                                                                                                                                  |
| 10  | `solution_details`              | KEEP (rename col) | `solution_details`                     | now    | `status`→`workflow_state` (verified→active, retired→archived); +`beneficiary_validation_status`                                                                                                   |
| 11  | `post_reactions`                | GENERALISE        | `reactions`                            | now    | polymorphic; kind set already `like/verify/save/share`                                                                                                                                            |
| 12  | `post_flags`                    | GENERALISE        | `flags`                                | now    | polymorphic                                                                                                                                                                                       |
| 13  | `post_moderation_actions`       | GENERALISE        | `moderation_actions`                   | now    | polymorphic; append-only                                                                                                                                                                          |
| 14  | `post_features`                 | RENAME            | `content_features`                     | now    | unchanged                                                                                                                                                                                         |
| 15  | `post_share_events`             | GENERALISE        | `share_events`                         | now    | polymorphic                                                                                                                                                                                       |
| 16  | `post_revisions`                | GENERALISE        | `revisions`                            | now    | polymorphic                                                                                                                                                                                       |
| 17  | `post_verifications`            | MERGE             | `endorsements` (`kind='verify_local'`) | now    | evidence+geo carry; weight via `formula_version`                                                                                                                                                  |
| 18  | `post_duplicate_suggestions`    | RENAME            | `content_duplicate_suggestions`        | now    | unchanged                                                                                                                                                                                         |
| 19  | `share_attributions`            | KEEP              | `share_attributions`                   | now    | FK now → `share_events`                                                                                                                                                                           |
| 20  | `tag_registry`                  | RENAME (+split)   | `tags` + `tags_i18n`                   | now    | `display_label_i18n jsonb`→`tags_i18n` rows                                                                                                                                                       |
| 21  | `category_meta`                 | KEEP (FK)         | `category_meta`                        | now    | `category text`→`category_id FK→categories`                                                                                                                                                       |
| 22  | `stakeholders`                  | KEEP (remap)      | `stakeholders`                         | now    | `jurisdiction_scope`(11)→`jurisdiction_layer`(9) per ADR 004; **absorbs `organizations` (E1)**: +`is_account`/`flags`/`onboarding_status`, `kind`+=`office` (E4)                                  |
| 23  | `problem_stakeholders`          | RENAME (remap)    | `content_stakeholders`                 | now    | → `entity_stakeholders` polymorphic content\|action_circle (E3); `relevance`→`relation` (B6); +`funder` (E6)                                                                                      |
| 24  | `help_articles`                 | KEEP              | `help_articles`                        | now    | unchanged                                                                                                                                                                                         |
| 25  | `feature_requests`              | KEEP              | `feature_requests`                     | now    | unchanged                                                                                                                                                                                         |
| 26  | `feature_request_votes`         | KEEP              | `feature_request_votes`                | now    | unchanged                                                                                                                                                                                         |
| 27  | `feature_request_comments`      | KEEP              | `feature_request_comments`             | now    | `moderation_status`→unified `moderation_state` (values already match)                                                                                                                             |
| 28  | `saathi_interest_signals`       | KEEP (+PII)       | `saathi_interest_signals`              | now    | +`redact_*` fns + `_safe` view                                                                                                                                                                    |
| 29  | `saathi_applications`           | KEEP (+PII)       | `saathi_applications`                  | now    | wire pgsodium for `aadhaar_full_encrypted`; +`_safe` view; storage cols→triples                                                                                                                   |
| 30  | `locality_digest_subscribers`   | GENERALISE        | `digest_subscriptions`                 | now    | +`tier`; keep `_safe` view + `redact_email`                                                                                                                                                       |
| 31  | `crisis_events`                 | KEEP              | `crisis_events`                        | now    | `helplines_jsonb` stays inline; evergreen list extracts to `crisis_helplines` [on-ship]                                                                                                           |
| 32  | `ai_suggestions`                | KEEP (extend)     | `ai_suggestions`                       | now    | convert `kind` to the `ai_suggestion_kinds` lookup (D1, 22 May 2026); +`intent_id`/`conversation_id`/`run_step_id` as plain uuid; **no DB FK ever** (app-validated)                               |
| 33  | `editorial_inbox`               | KEEP              | `editorial_inbox`                      | now    | unchanged; `editorial_inbox_metrics_30d` view carries                                                                                                                                             |
| 34  | `story_to_vastra_clickthroughs` | KEEP              | `story_to_vastra_clickthroughs`        | now    | RENAME → `referral_clickthroughs` — Vastra dropped; generalised for SevaShop story chips + future outbound partners                                                                               |
| 35  | `audit_log`                     | KEEP (+partition) | `audit_log`                            | now    | add monthly RANGE partitioning + 12-mo archive                                                                                                                                                    |
| 36  | `ai_interactions`               | KEEP (extend)     | `ai_interactions`                      | now    | +`conversation_id`/`intent_id`/`run_step_id` uuid cols                                                                                                                                            |
| 37  | `user_interests`                | KEEP              | `user_interests`                       | now    | unchanged                                                                                                                                                                                         |
| 38  | `rate_limit_policies`           | KEEP              | `rate_limit_policies`                  | now    | unchanged                                                                                                                                                                                         |
| 39  | `rate_limit_counters`           | KEEP              | `rate_limit_counters`                  | now    | unchanged (service-only)                                                                                                                                                                          |
| 40  | `system_thresholds`             | KEEP (FK)         | `system_thresholds`                    | now    | `scope_category`→`scope_category_id FK`                                                                                                                                                           |
| 41  | `seed_runs`                     | KEEP              | `seed_runs`                            | now    | unchanged                                                                                                                                                                                         |
| 42  | `events`                        | KEEP (extend)     | `events`                               | now    | +`meeting_place_id`, `cover` triple, `online_url`; `visibility` (public/members*only) kept as the \_audience* axis (distinct from `content.visibility`)                                           |
| 43  | `events_rsvps`                  | RENAME            | `event_rsvps`                          | now    | +`attended_at`                                                                                                                                                                                    |

**Nothing is dropped at the _table_ level** — 43/43 carry forward (37
KEEP/extend, 5 RENAME, 5 GENERALISE-to-polymorphic, 1 MERGE). **Column-level
fate is proven in Part 2b**, the exhaustive preserve/rename/drop ledger
(verified against all 33 migrations). Only two table-level disappearances
exist: the `post_*` family folds into polymorphic equivalents, and
`post_verifications`→`endorsements` — both lossless (backfills B5/B7). Net
column-level loss is **one column** (`post_media.public_url`, superseded).

---

## Part 2 — data backfills (the non-trivial ones)

> All backfills run in the v2 cutover (Phase C), Test first then Live, via
> GitHub Actions. Idempotent where possible. Counts come from the live DB
> at cutover time.

- **B1 · `posts.tags text[]` → `entity_tags` rows.** For each post, explode
  `tags[]`; resolve aliases through `tag_registry`/`tags`; insert
  `(entity_type='content', entity_id, tag_id)`. Keep a denormalised
  `content.tags_cache text[]` for read speed (source of truth =
  `entity_tags`). Same explode for `solution_details.applicable_categories`
  \+ `applicable_locality_types`, `inspiration_details.applicable_categories`
  \+ `applicable_locality_types` (→ `entity_tags`, `category='locality_type'`);
  `help_articles.persona_tags`
  (→ stays a column; persona tags are not entity_tags),
  `saathi_applications.key_skills` (→ stays a column; not taxonomy).
- **B2 · `tag_registry.display_label_i18n jsonb` → `tags_i18n` rows.** One
  row per `(tag_id, locale)`; `source='human'`.
- **B3 · `localities.type` → `layer`** per ADR 004: `city`→`locality`|`city`
  (per-row judgment for the 12 pilots), `state`→`state`, `ward`→`locality`,
  `taluka`→`area_cluster`, `district`→`district`. `lat`/`lng` →
  `center geography(point)`; rebuild `path`/`canonical_url_path` via the
  parent-walk trigger.
  **`pincode`-type rows are not deleted blind.** `pincode` is a `type` value,
  not a column, and the 12 pilots were seeded `city/state/ward/taluka`, so
  there are **zero** pincode rows today — but the procedure is specified for
  safety: for any pincode-type row, (1) append its pincode to the parent's
  `pincodes text[]`; (2) **retarget every FK** that points at it. The eight
  tables with a `localities` FK are `content.locality_id`,
  `profiles.primary_locality_id`, `stakeholders.locality_id`,
  `events.locality_id`, `digest_subscriptions.locality_id`,
  `crisis_events.locality_id`, `platform_roles.scope_locality_id`,
  `system_thresholds.scope_locality_id` (plus all v2 circle / meetup /
  saathi-assignment FKs). (3) Assert a zero count
  (`… WHERE locality_id = <pincode row id>` = 0) per table before removal;
  abort the cutover if any check is non-zero.
- **B4 · `stakeholders.jurisdiction_scope`(11) → `jurisdiction_layer`(9)**
  per ADR 004: household/street→`neighbourhood`,
  locality/ward*or_panchayat→`locality`, block→`area_cluster`,
  city/district/state→same, national→`country`, multi_state→`macro_region`,
  `international`→`jurisdiction_layer` left null **and** the **new v2 column**
  `stakeholders.cross_border bool` set true. (`cross_border` does **not** exist
  today — it is a v2 addition on the fresh build, default false; the original
  blueprint draft wrongly implied it existed.) Every other existing
  stakeholder column maps 1:1 and is preserved: `pincode`, `district`,
  `state`, `website`, `description`, `notes`, `category`, `jurisdiction_value`,
  `mandate_summary`, `primary_lever`, `citizen_grievance_channel`,
  `key_programs`, `last_verified_year`, `state_code`, `city_slug`, `source`;
  `logo_url`→`logo` storage triple; `contact_email`/`contact_phone` gain
  `redact*\*`+ a`stakeholders_safe` view.
- **B5 · `post_media.storage_path` → `(file_bucket, file_key,
file_visibility)`.** Parse the existing path: bucket from the storage
  prefix, key = the rest, visibility from the bucket (`post-media`→public,
  `post-media-private`→private). Same shape for every storage column
  (see [storage-r2-map](storage-r2-map.md)).
- **B6 · `problem_stakeholders.relevance` → `entity_stakeholders.relation`**:
  `owner`→`responsible`, `notified`→`contributor`, `follower`→`supporter`.
  `affected` has no legacy source (new value, no backfill). `entity_type` fixed
  to `'content'` for all migrated rows; `action_circle` rows are new inserts.
- **B7 · `post_verifications` → `endorsements`**: insert one endorsement per
  verification with `entity_type='content'`, `kind='verify_local'`,
  `evidence` from `photo_url`, **`note`→`endorsements.comment`**, `geo_lat/lng`
  carried, `weight` computed from the endorser's badges via
  `formula_version=1`, `granted_at=created_at`.
- **B8 · status/verification enums → unified `workflow_state`** (see Part 4).
- **B9 · `locality_digest_subscribers` → `digest_subscriptions`**: 1:1 row
  copy; set `tier='free'` for existing rows; keep `unsubscribe_token`,
  razorpay ids, and the `_safe` view + `redact_email`.
- **B10 · `stakeholders.category` (A–J) → also `entity_tags` (additive, D5
  hybrid)**: for each stakeholder, map its A–J letter to the matching sector
  `categories`/`tags` slug and insert an `entity_tags` row
  (`entity_type='stakeholder'`). **Non-destructive — the `category` column is
  retained as a legacy mirror** (keep + also tag, founder ruling 22 May 2026);
  idempotent on `(entity_type, entity_id, tag_id)`. Seeds the 10-bucket
  A→slug … J→slug map.

No backfill silently changes meaning; B3/B4/B6 are documented value maps,
B7 is the only cross-table move and is additive (originals readable until
cutover verified).

---

## Part 2b — column-level ledger (preserve / rename / drop)

Verified against an exhaustive read of all 33 migrations. **Exactly one
column is dropped**; everything else is preserved or value-renamed. Deltas
only — any column not listed is **preserved 1:1** (modulo the storage-triple
and `*_i18n` conventions). Two structural renames apply across families:
every `post_*`→polymorphic table renames `post_id`→`entity_id` (and gains
`entity_type`); every content sidecar / i18n renames `post_id`→`content_id`.

- **`posts`→`content`:** rename `canonical_post_id`→`canonical_content_id`;
  `tags text[]`→`tags_cache` (denorm) + `entity_tags` rows (B1); `type` gains
  `news`. Add `category_id`, `current_stage`, `stage_entered_at`, `static_og`
  triple. Preserve `adopted_from_editorial`/`adopted_at`/`adopted_by`,
  `edited_at`, `is_editorial`, `geo_blocked_in`, all counters.
- **`post_i18n`→`content_i18n`:** rename `body`→`body_md`; add `summary_md`,
  `source`. `search_tsv` preserved.
- **`post_media`→`media`:** `storage_path`→`(file_*)` triple, `captions_path`
  →`captions` triple (B5); add `entity_type`. **DROP `public_url` — the only
  dropped column** (superseded by the triple + a read-time URL adapter,
  R2-ready). Preserve `width`, `height`, `duration_s`, `alt_text`,
  `transcript`, `position`, `created_by`.
- **`problem_details`:** move `category`→`content.category_id`; add
  `beneficiary_count`. Preserve `status` (operational enum), `status_changed_at`,
  `status_changed_by`, `severity`, `pincode`, `lat`, `lng`.
- **`solution_details`:** rename `status`→`workflow_state` (verified→active,
  retired→archived); `applicable_categories`/`applicable_locality_types`
  →`entity_tags`; rename `inspired_by_post_id`→`inspired_by_content_id`; add
  `beneficiary_validation_status`. **Preserve all four `estimated_*`**,
  `materials_required`, `methodology_md`, `verified_by/at`,
  `verification_notes`, `rejected_at/reason`, `submitted_for_review_at`,
  `adopted_count`.
- **`inspiration_details`:** rename `verification_status`→`workflow_state`;
  `inspires_solution_template_id`→`inspires_solution_id`; `applicable_*`
  →`entity_tags`; `source_thumbnail_url`→`source_thumbnail` triple. **Preserve
  `source_language`**, `source_url`, `source_platform`, `source_creator_handle`,
  `verified_by/at`.
- **`post_reactions`→`reactions`:** add `entity_type` (PK becomes
  `(entity_type, entity_id, user_id, kind)`); `kind` preserved.
- **`post_flags`→`flags`:** add `entity_type`; **preserve `note`**, `reason`,
  `status`, `reporter_id`, `resolved_by/at`.
- **`post_moderation_actions`→`moderation_actions`:** add `entity_type`;
  `action` gains `lock`/`unlock`; preserve `reason`.
- **`post_features`→`content_features`:** rename table; **preserve `reason`**
  - all scope/priority/time-box columns.
- **`post_share_events`→`share_events`:** add `entity_type`.
- **`post_revisions`→`revisions`:** add `entity_type`; **preserve `reason`
  and `edited_at`** + `title_before`/`body_before`/`locale`/`editor_id`.
- **`post_duplicate_suggestions`→`content_duplicate_suggestions`:** `status`
  value `open`→`pending` (enum unification); rest preserved.
- **`tag_registry`→`tags`:** PK `canonical_tag`→`id` + `slug unique`;
  `display_label_i18n`→`tags_i18n` rows (B2). **Preserve `aliases`,
  `replaces_with`**, `category`, `status`, `usage_count`, `approved_by/at`.
- **`category_meta`:** retype `category text`→`category_id FK→categories`;
  preserve `sensitive`, `notes`.
- **`localities`:** rename `type`→`layer` (B3); `lat`/`lng`→`center` (B3); add
  `path`, `canonical_url_path`, `lgd_code`, `aliases`, `pincodes`, `boundary`,
  `osm_admin_level`, `archetype`, `is_emergent_site`, `metadata`, `name_local`.
  Preserve `name`, `slug`, `parent_id`.
- **`stakeholders`:** rename `jurisdiction_scope`→`jurisdiction_layer` (B4);
  `logo_url`→`logo` triple; add **new** `cross_border`, `org_id`. **All 16
  other existing columns preserved** (see B4).
- **`problem_stakeholders`→`entity_stakeholders`:** add `entity_type` (fixed
  to `'content'` for migrated rows); rename `post_id`→`entity_id`;
  `relevance`→`relation` (B6); gains `action_circle` as a second entity type.
- **`moderator_roles`→`platform_roles`:** table rename only; all columns 1:1.
- **`locality_digest_subscribers`→`digest_subscriptions`:** add `tier` (B9);
  all else 1:1 (razorpay ids, `unsubscribe_token`, `_safe` view).
- **`events`:** add `meeting_place_id`, `cover` triple, `online_url`;
  **preserve `description`**, `venue`, `capacity`, `linked_circle_*`,
  `visibility`, `status`. **`events_rsvps`→`event_rsvps`:** rename
  `user_id`→`profile_id`, `created_at`→`rsvped_at`; add `status`, `attended_at`.
- **`crisis_events`:** keep `title_i18n`/`body_md_i18n`/`off_ramp_md_i18n` as
  jsonb (editorial-only — explicit exception to the i18n-sidecar rule, see
  decisions C1); add `verified_at`, `off_ramp_at`, `abuse_review_status`,
  `severity`. Preserve `on_shift_editor_name`, `helplines_jsonb`.
- **`ai_suggestions` / `ai_interactions`:** add `intent_id`/`conversation_id`/
  `run_step_id` (uuid, **no DB FK**); `ai_suggestions.kind` widened (~18).
- **`system_thresholds`:** `scope_category`→`scope_category_id FK`.
- **`audit_log`:** columns unchanged; created **partitioned** (RANGE monthly)
  at freeze (not converted later).
- **`saathi_applications`:** storage-path columns→triples; offer-letter /
  completion-certificate also **projected** into the new `certificates`
  registry (the app columns remain the source — no loss).
- **`post_verifications`→`endorsements`** (B7); **`profiles`** `avatar_url`
  →`avatar` triple + new identity columns.

**Preserved 1:1** (no change beyond conventions): `idea_details`,
`share_attributions`, `help_articles`, `feature_requests`,
`feature_request_votes`, `feature_request_comments`
(`moderation_status`→`moderation_state`, value-identical),
`saathi_interest_signals` (+redact/`_safe`), `user_interests`,
`rate_limit_policies`, `rate_limit_counters`, `seed_runs`, `editorial_inbox`,
`story_to_vastra_clickthroughs` (renamed → `referral_clickthroughs`).

> **Net column-level loss across all 43 tables: one column**
> (`post_media.public_url`). Every status/verification rename is a
> value-preserving remap (Part 4); every other column is preserved or moved
> to a documented home.

---

## Part 3 — new tables, by create timing (core-freeze)

### 3a · Create now (~36 new, alongside the 43 carried forward)

These back features that are live or in the next 1–2 phases (Trust layer,
taxonomy, circles, memberships, search), or are cross-cutting infra that
circles/events need immediately:

- **Identity/prefs:** `profiles_i18n`, `stakeholder_members` (← `org_members`;
  `organizations` merged into `stakeholders` per E1),
  `user_preferences`, `user_follows`, `notifications`, `invites`.
- **Trust:** `authority_credentials`, `platform_roles` (rename),
  `endorsements` (absorbs verifications), `user_trust_metrics`.
- **Location:** `localities_i18n`, `locality_disambiguations`,
  `planning_regions`, `locality_planning_regions` (ADR 002/005, near-term).
- **Taxonomy:** `tags`+`tags_i18n` (rename/split), `entity_tags`,
  `categories`+`categories_i18n`, `category_meta` (FK).
- **Content infra:** `media`/`reactions`/`comments`/`flags`/
  `moderation_actions`/`revisions`/`entity_relations`/`share_events`
  (generalised), `comments` (new, P2), `stage_transitions`,
  `impact_metrics`, `retrospectives`.
- **Stakeholders:** `entity_stakeholders` (generalise ← `problem_stakeholders`);
  `stakeholders` absorbs `organizations` + gains `is_account`/`office` (E1/E4).
- **Action Circles (P3.0):** `action_circles`, `action_circle_members`,
  `action_circle_problems`,
  `subprojects`, `milestones`, `tasks`, `circle_obstacles`.
- **Local Circles (P2.x):** `local_circles`, `local_circle_members`,
  `local_circle_meetups`, `local_circle_meetup_rsvps`, `meeting_places`.
- **SevaLeaders (P2.13):** `sevaleader_profiles`.
- **Saathi:** `saathi_assignments` (needs `localities.layer`),
  `seva_hours_ledger`.
- **Memberships (State Pass live):** `membership_tiers`, `wallets`,
  `transactions`, `subscriptions`, `donation_referrals`, `webhook_events`.
- **Search/AI:** `embeddings`, `ai_suggestion_kinds` (D1 lookup — seeded ~23
  rows at cutover; new AI surfaces are rows thereafter).
- **Shared registry:** `certificates` (Saathi + SwaVikas + future).
- **Support/grievance:** `support_tickets`, `support_ticket_messages`.
- **Config:** `system_config`, `stage_slas`.

### 3b · Create on-ship (~39 forward, additive when the feature lands)

Each is a brand-new table (or small cluster) with **no FK from an existing
table**, so creating it later is purely additive — it does not alter or
backfill anything frozen. Trigger = the named feature/phase.

| Tables                                                                                                                                                                                                                                | Create when                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `consent_receipts`, `reformed_actor_re_entries`                                                                                                                                                                                       | DPDP consent UI / re-entry flow                                   |
| `outcome_verifications`                                                                                                                                                                                                               | Outcome Verifier role ships                                       |
| `locality_relations`, `locality_saturation_metrics`                                                                                                                                                                                   | locality DAG / bloom metrics                                      |
| `government_schemes`, `content_schemes`                                                                                                                                                                                               | schemes phase (P4)                                                |
| `missions` (← `campaigns`, E5), `office_holders` (E4)                                                                                                                                                                                 | strategic parent (National/State/District) / position tenures     |
| `action_circle_governance`, `ppnc_participation`, `government_cap_log`, `ppnc_exits`, `og_dataset_references`, `government_collaboration_log`, `election_window_blackouts`                                                            | P-P-N-C Mission Action Circles                                    |
| `kendras`, `kendra_activation_criteria`                                                                                                                                                                                               | Kendra hubs                                                       |
| `webinars`, `sevathons`, `sevathon_participants`, `sevathon_outputs`, `summits`                                                                                                                                                       | Events P3.5 / SevaThons P4                                        |
| `SwaVikas_*` (6)                                                                                                                                                                                                                      | SwaVikas P4                                                       |
| `sevaleader_availability`                                                                                                                                                                                                             | SevaLeader opt-in                                                 |
| `saathi_cohorts`, `saathi_cohort_members`, `saathi_care_pods`, `saathi_care_checkins`, `saathi_sabbaticals`, `governance_bodies`, `governance_body_members`, `youth_payouts`                                                          | Saathi cohort/care/governance build                               |
| `accessibility_concerns`                                                                                                                                                                                                              | a11y reporting UI                                                 |
| `crisis_helplines`                                                                                                                                                                                                                    | evergreen helpline directory extraction                           |
| `mediation_cases`                                                                                                                                                                                                                     | mediation P-?                                                     |
| `entitlements`, `sponsorships`                                                                                                                                                                                                        | entitlement/sponsor features                                      |
| `digest_issues`, `patrons`, `patron_subscriptions`                                                                                                                                                                                    | digest print / patron tiers                                       |
| commerce (`sevashop_*`, `solution_template_royalties`, `grant_*`)                                                                                                                                                                     | SevaShop / grants                                                 |
| voice (`conversations`, `utterances`, `intents`) + run executor (`solution_runs`, `solution_run_steps`, `solution_run_step_assignments`) + DAG (`solution_template_steps`, `solution_template_step_types`, `solution_template_edges`) | voice-first / agentic templates                                   |
| media house (`editorial_drafts`, `charter_classifier_blocks`, `slow_news_exceptions`, `social_publishes`, `compass_*`, `charter_versions`)                                                                                            | media house P6                                                    |
| awards (`awards`, `awards_nominations`, `awards_peer_reviews`, `awards_anomaly_findings`, `micro_grants`)                                                                                                                             | Awards P4                                                         |
| `story_details`                                                                                                                                                                                                                       | Stories P4 (today `type='story'` ships bare)                      |
| `cta_overrides`, `ai_cost_limits`, `no_ai_cadence_log`                                                                                                                                                                                | per-locality CTA experiments / AI cost governance / No-AI cadence |

> **Freeze guarantee under core-freeze:** none of the 3b creations touch a
> frozen table. The columns on _existing_/create-now tables that reference
> forward tables (`ai_suggestions.intent_id`/`conversation_id`/`run_step_id`,
> `ai_interactions.*`, **`authority_credentials.source_track_id`**,
> **`action_circles.campaign_id`** — the last two demoted from real FKs to
> plain uuid by the R1 fix, 22 May 2026) stay plain `uuid`,
> **application-validated, with no DB FK ever** — so the forward tables ship
> without touching these rows. **There is no freeze exception** (the earlier
> "add FK later" plan is withdrawn — see
> [freeze-checklist](freeze-checklist.md) "Freeze exceptions: none").

### 3c · Cluster 23 (v2.1 additions) — create timing (added 22 May 2026)

The 13 cluster-23 tables were absent from this ledger — the root cause of the
new-table count drift (catalog "~88 new" vs ledger ~75) flagged in the freeze
review. Their timing:

- **Create now** (pair with live / near-term infra; full RLS negatives ship at
  cutover, not "per-story"): `points_ledger` (pairs with `wallets`), `claims`
  (v2.1 placeholder-claim bootstrap — consent-and-dpdp §9), `membership_addons`
  (pairs with `membership_tiers`).
- **Create on-ship** (additive; no FK from a frozen table): `seva_commitments`,
  `content_providers`, `revenue_share_agreements`, `partner_payouts`,
  `promo_codes`, `promo_code_redemptions`, `affiliates`, `affiliate_referrals`,
  `promotions`, `yatras`, `yatra_participants`.

All link other entities **by uuid** (no FK from a frozen table), so every
on-ship creation stays purely additive.

---

## Part 4 — enum unification (the ~8 divergences → uniform vocabulary)

Authoritative unified vocabularies; per-type CHECK subsets noted.

| Concept                    | Old (divergent)                                                                                             | v2 (unified)                                                                                                                                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publication visibility     | `posts.visibility` public/unlisted/private                                                                  | `content.visibility` **public\|unlisted\|private**                                                                                                                                             |
| Moderation state           | `posts.moderation_status` (+under_review) vs `feature_request_comments.moderation_status` (no under_review) | `moderation_state` **visible\|under_review\|hidden\|removed** (comments use visible/hidden/removed subset)                                                                                     |
| Content workflow           | `inspiration.verification_status` (draft/in_review/verified/rejected) vs `solution.status` (+retired)       | `workflow_state` superset **draft\|in_review\|active\|rejected\|archived**; `verified→active`, `retired→archived`. Subsets: solution = full set; inspiration = draft/in_review/active/rejected |
| Pending-action state       | `post_duplicate_suggestions.status` (open/…) vs `ai_suggestions.status` (pending/…)                         | **pending\|accepted\|rejected\|expired** (dedup `open→pending`)                                                                                                                                |
| Problem operational status | `problem_details.status`                                                                                    | unchanged: **reported\|acknowledged\|in_progress\|resolved\|archived** (problem-specific; not the generic workflow)                                                                            |
| Event status               | `events.status`                                                                                             | unchanged: **scheduled\|cancelled\|completed** (domain-specific lifecycle)                                                                                                                     |
| Terminal naming            | `archived`/`retired`/`rejected` mixed                                                                       | one word per concept: `archived` = retired/closed, `rejected` = failed review, `resolved` = problem solved                                                                                     |
| `source` column collisions | `post_duplicate_suggestions.source`, `saathi_interest_signals.source`, `stakeholders.source`                | left as-is (genuinely different domains; documented as distinct, not unified)                                                                                                                  |

> Note: this fixes a gap in the first-pass [tables](tables.md)/[decisions](decisions.md)
> draft, which omitted `rejected` from the solution/inspiration
> `workflow_state` subset. The authoritative subset includes `rejected`.

---

## Part 5 — cutover sequence (Phase C, post-approval — not now)

1. Stand up v2 schema on a fresh Supabase branch (Test). Create all `[now]`
   tables + RLS + functions + triggers.
2. Backfill B1–B9 from a snapshot; run RLS negative tests
   ([rls-matrix](rls-matrix.md)); verify counts match source.
3. Storage: rewrite path columns to triples (B5); buckets unchanged until
   the separate R2 cutover.
4. Schema-parity check Test↔Live (`pnpm db:diff`); then repeat against Live
   via GitHub Actions with the human gate on `supabase-live`.
5. `[on-ship]` tables are _not_ created in the cutover — each lands with
   its feature PR.

Cutover risk register, rollback (PITR), and the seed manifest live in
[runbook.md](../runbook.md); the cutover PR follows blueprint approval.
