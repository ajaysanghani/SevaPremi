# SevaPremi — Data Model

> Companion to [architecture.md](architecture.md). Conceptual ERD + entity
> reference. Authoritative schema lives in `packages/db/schema/*.ts` and
> `supabase/migrations/*.sql`.
>
> Version 0.1 · April 2026

---

## 1. Conventions

Every table (unless marked otherwise) has:

- `id uuid primary key default gen_random_uuid()`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()` (trigger-maintained)
- `created_by uuid references auth.users(id)` (where user-authored)
- `deleted_at timestamptz` (soft delete)
- `slug text unique` (on public-page entities)
- `tsv tsvector` (on searchable entities) with a generated column +
  `GIN` index
- RLS enabled. Public-read only if `is_public = true` and
  `deleted_at is null`.

Every writeable domain table has a companion `*_history` table (JSON
snapshot + actor) for audit.

---

## 2. Conceptual ERD

```
┌─────────────┐   ┌───────────────┐   ┌──────────────────────┐
│  auth.users │──▶│   profiles    │──▶│ profile_stakeholder_ │
└─────────────┘   └───────┬───────┘   │       roles          │
                          │           └──────────────────────┘
                          │
       ┌──────────────────┼────────────────────────────┐
       │                  │                            │
┌──────▼──────┐    ┌──────▼─────────┐          ┌───────▼────────┐
│  follows    │    │ saathi_        │          │ org_members    │
│ (polymorph) │    │  assignments   │          │                │
└─────────────┘    └────────┬───────┘          └────────┬───────┘
                            │                           │
                            ▼                           ▼
                      ┌───────────┐               ┌──────────────┐
                      │ localities│               │organizations │
                      └─────┬─────┘               └──────────────┘
                            │
       ┌────────────────────┼───────────────────────────┐
       │                    │                           │
┌──────▼──────┐      ┌──────▼──────┐            ┌───────▼────────┐
│  problems   │──────│ problem_    │────────────│    tags        │
│             │      │  tags       │            └────────────────┘
│             │      └─────────────┘
│             │      ┌─────────────┐            ┌────────────────┐
│             │──────│ problem_    │────────────│ government_    │
│             │      │  schemes    │            │  schemes       │
│             │      └─────────────┘            └────────────────┘
│             │
│             │      ┌─────────────┐            ┌────────────────┐
│             │──────│ problem_    │────────────│ stakeholder_   │
│             │      │ stakeholders│            │  kinds         │
│             │      └─────────────┘            └────────────────┘
│             │
│             │      ┌─────────────┐
│             │──────│ problem_    │
│             │      │  votes      │
│             │      └─────────────┘
└──────┬──────┘
       │
       │      ┌─────────────┐      ┌───────────────────┐
       │      │solution_    │──────│solution_template_ │
       │      │ templates   │      │     steps         │
       │      └──────┬──────┘      └───────────────────┘
       │             │
       ▼             ▼
┌─────────────┐   ┌────────────┐     ┌──────────────┐      ┌───────────┐
│  missions   │──▶│  action_   │────▶│  projects    │─────▶│ milestones│
└─────────────┘   │  circles   │     └──────┬───────┘      └────┬──────┘
                  └─────┬──────┘            │                    │
                        │                   ▼                    ▼
                        ▼              ┌──────────┐       ┌────────────┐
                 ┌──────────────┐      │  tasks   │       │            │
                 │circle_members│      └──────────┘       │            │
                 └──────────────┘
                                                          │            │
                                                          └────────────┘

┌──────────────┐   ┌──────────────┐   ┌────────────────────┐
│   wallets    │──▶│ transactions │   │ donation_referrals │
│ (membership) │   │ (membership) │   │  (not our money)   │
└──────────────┘   └──────────────┘   └────────────────────┘

┌──────────────┐   ┌──────────────┐
│ai_interactions│  │ai_suggestions│
└──────────────┘   └──────────────┘

┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│activity_events│  │notifications │   │   invites    │
└──────────────┘   └──────────────┘   └──────────────┘
```

---

## 3. Identity & Profiles

### `users`

- 1:1 with `auth.users` (Supabase Auth).
- Holds non-auth metadata: `phone`, `email`, `preferred_locale`,
  `last_active_at`.

### `profiles`

- `user_id` → `users.id`
- `kind enum('personal','family','org_rep')`
- `display_name`, `handle unique`, `avatar_url`, `bio`, `locality_id`,
  `is_public bool`, `language_pref`.
- One user can own **multiple profiles** — the product model assumes
  hats, not accounts.

### `stakeholder_kinds`

Lookup table: `Individual, Family, Youth, Kid, Club, Housing Society,
Association, School, College, University, Donor Individual, Family
Office, Philanthropy Fund, Donor Agency, International Fund, NRI, NRI
Group, Startup, Service Provider, Innovator, Impact Investor, Soft-Loan
Provider, Financial Institution, Government Body, Domain Expert, Saathi`.

### `profile_stakeholder_roles`

M:N between `profiles` and `stakeholder_kinds`. Unique
`(profile_id, stakeholder_kind_id)`.

### `organizations`

- Non-individual entities: schools, NGOs, FIs, government bodies.
- `legal_name`, `registered_number`, `type`, `website`, `locality_id`,
  `flags jsonb` (80G, 12A, FCRA, CSR-registered — display only).

### `org_members`

- M:N between `profiles` and `organizations`, with `role enum(
'owner','admin','member','viewer')`.

---

## 4. Geography

### `localities`

- `type enum('state','district','taluka','ward','pincode','city')`
- `parent_id uuid references localities(id)` (self-ref)
- `path ltree` — maintained by trigger; enables fast ancestry queries.
- `name`, `name_local`, `lgd_code`, `pincode`, `center geography(POINT)`,
  `boundary geography(POLYGON)` (optional).

### `locality_aliases`

Multilingual + alt-spelling lookup. `(locality_id, locale, alias)`.

### `saathi_assignments`

- `profile_id`, `locality_id`, `started_at`, `ended_at nullable`, `role
enum('primary','secondary')`, `notes`.
- Multiple Saathis per locality allowed; one `primary` per locality per
  tenure.

---

## 5. Problems & Taxonomy

### `problem_categories`

Self-referential. `parent_id`, `depth in (1,2,3)` (check constraint),
`slug`, `name_i18n` via `problem_categories_i18n`.

### `tags`

Normalised free-form tags: `slug`, `label`, `usage_count`.

### `problems`

- `title`, `body_md`, `category_id`, `locality_id nullable`,
  `severity enum('low','medium','high','critical')`,
  `status enum('open','adopted','in_progress','resolved','archived')`.
- `slug`, `tsv` (generated), `is_public default true`.
- Public page at `/problems/[state]/[district]/[slug]`.

### `problem_tags`

M:N, unique `(problem_id, tag_id)`.

### `problem_stakeholders`

Which stakeholder kinds are most _affected_ and most _able to help_.
`(problem_id, stakeholder_kind_id, relation enum('affects','empowers'))`.

### `problem_schemes`

Links to `government_schemes`. `(problem_id, scheme_id, relevance
enum('direct','partial'))`.

### `problem_votes`

- `profile_id`, `problem_id`, `value in (-1, 1)`, unique
  `(profile_id, problem_id)`.
- Aggregate `upvotes`, `downvotes`, `score` maintained on `problems` via
  trigger.

---

## 6. Solutions

### `solution_templates`

- `author_profile_id` (must have `Domain Expert` role),
  `category_id`, `title`, `summary_md`, `body_md`, `version int`,
  `status enum('draft','published','retired')`, `slug`.

### `solution_template_steps`

- Ordered: `template_id`, `ordinal`, `title`, `body_md`,
  `roles_required jsonb`, `budget_template jsonb`, `kpi_template jsonb`.

---

## 7. Missions & Action Circles

### `missions`

- `change_leader_profile_id`, `scope enum('locality','cause')`,
  `locality_id nullable`, `category_id nullable`, `title`, `pitch_md`,
  `goal_md`, `starts_at`, `ends_at nullable`, `visibility enum(
'public','invited')`, `status enum('draft','recruiting','running',
'completed','archived')`, `slug`.
- Public page at `/missions/[slug]`.

### `action_circles`

- `mission_id`, `name`, `description`, `is_open bool`.

### `circle_members`

- `circle_id`, `profile_id`, `role enum('leader','coordinator',
'contributor','volunteer','funder')`, `joined_at`.

### `projects`

- `circle_id`, optional `template_id` (cloned from), `title`,
  `goal_md`, `status`, `budget_inr numeric`.

### `milestones`

- `project_id`, `title`, `due_on date`, `status`.

### `tasks`

- `project_id`, `milestone_id nullable`, `title`, `kind enum(
'crowdfund','vendor_hire','volunteer','docs','event','outreach',
'other')`, `assignee_profile_id nullable`, `status`, `due_on`.

---

## 8. Membership Wallet & Donation Referrals

SevaPremi is **not** a donation custodian. This section reflects that.

### `wallets`

- Exactly one per profile (membership ledger) + one platform revenue
  wallet (singleton).
- `profile_id nullable` (null for the platform wallet), `kind enum(
'profile','platform')`, `currency default 'INR'`, `balance numeric`
  (materialised from transactions).

### `membership_tiers`

- `slug`, `name`, `stakeholder_kind_id nullable`, `price_inr`,
  `billing_period enum('month','year','lifetime','one_time')`,
  `features jsonb`, `is_active`.

### `transactions`

Immutable. Only membership-revenue events. INSERT-only, no UPDATE / DELETE.

- `profile_id`, `tier_id nullable`, `amount_inr`, `currency`,
  `kind enum('membership','subscription','sponsorship','refund')`,
  `status enum('pending','succeeded','failed','refunded')`,
  `external_ref text` (Razorpay payment id), `metadata jsonb`.

### `donation_referrals`

Tracks donations that pass through our UI. **Never holds money.**

- `mission_id nullable`, `problem_id nullable`, `ngo_id`, `donor_profile_id
nullable` (for anonymous donors), `amount_inr nullable` (known only
  when the NGO's partner reports back), `currency`, `status enum(
'initiated','confirmed','failed','unknown')`, `external_ref text`
  (NGO-side partner payment id), `reported_by enum('ngo','partner',
'user','none')`, `occurred_at`.
- Powers leaderboards and social-proof counters. Clearly labelled as
  "reported" in UI.

### `ngos`

Subset of `organizations` with additional fields: `payment_handle`
(the NGO's own donation URL or payout account with a partner),
`flags jsonb` (80G, 12A, FCRA status — display only),
`last_verified_at`.

---

## 9. Public Data

Seeded and periodically refreshed from public sources. Read-only for
users.

### `government_schemes`

`name`, `ministry`, `scheme_code`, `summary_md`, `eligibility_md`,
`url`, `scope enum('central','state','district')`, `state_locality_id
nullable`, `sdg_target_ids uuid[]`.

### `census_indicators`

`locality_id`, `indicator`, `year`, `value numeric`, `unit`, `source`.

### `sdg_goals` + `sdg_targets`

Standard UN SDG taxonomy.

---

## 10. Engagement & Growth

### `follows`

Polymorphic. `profile_id`, `subject_type enum('problem','locality',
'mission','profile','organization')`, `subject_id`. Unique on all three.

### `invites`

- `inviter_profile_id`, `token unique`, `target_contact` (phone/email),
  `scope enum('platform','mission','circle')`, `status enum('pending',
'accepted','expired','revoked')`, `expires_at`.
- On accept, credited to the inviter's `referrals` counter.

### `activity_events`

**Append-only.** One row per meaningful action — follow, join, create,
edit, donate-referral-initiated, mission-milestone-completed, etc.
`actor_profile_id nullable`, `subject_type`, `subject_id`, `verb`,
`payload jsonb`, `occurred_at`.

Used for:

- The public activity stream on every mission / locality / profile page.
- Product analytics joins.
- The cryptographically-chained audit trail for mission ledgers.

### `notifications`

`profile_id`, `kind`, `payload jsonb`, `channels text[]` (in_app,
email, sms), `read_at`, `sent_at`.

---

## 11. AI / Agents

### `ai_interactions`

Every AI call is logged here. `actor_profile_id nullable`,
`agent enum(...)`, `model`, `input_tokens`, `output_tokens`,
`latency_ms`, `cost_usd`, `input_hash`, `output_hash`, `outcome enum(
'ok','rejected','error')`.

### `ai_suggestions`

Staging area for all agentic writes. `agent`, `subject_type`,
`subject_id nullable` (null when proposing a new entity), `proposed
jsonb`, `accepted_by uuid nullable`, `accepted_at timestamptz nullable`,
`rejected_reason text nullable`.

**Invariant**: no agent identity has INSERT/UPDATE on any domain table.
Promotion happens via a stored procedure that requires a real user
`auth.uid()`.

### `embeddings`

Polymorphic vector store for semantic search, dedup, clustering, and
recommendations. Vectors generated by the self-hosted embedding service
(see [architecture.md §8a](architecture.md)).

- `subject_type enum('problem','circle','template','comment','utterance')`,
  `subject_id uuid`.
- `model text` (e.g. `multilingual-e5-base`), `dim int` (e.g. `768`).
- `vector vector(768)` — pgvector.
- `content_hash text` for change-detection / re-embed avoidance.
- `unique(subject_type, subject_id, model)`.

The `model` + `dim` columns are load-bearing: swapping embedding
models is a background re-embed + read-path flag flip, not a migration.

Index: `USING ivfflat (vector vector_cosine_ops) WITH (lists = 100)`.
Tune `lists` when row count crosses 100k.

---

## 12. Monetisation (scaffolded)

### `subscriptions`

Per profile or organisation. `tier_id`, `status`, `current_period_end`,
`cancel_at_period_end`, `external_ref` (Razorpay subscription id).

### `entitlements`

Per profile / org. `key text` (e.g. `saathi_copilot.advanced`),
`granted_via enum('tier','grant','trial')`, `granted_at`, `expires_at`.

### `sponsorships`

Featured / sponsored missions. `mission_id`, `sponsor_org_id`, `tier`,
`amount_inr`, `starts_on`, `ends_on`, `disclosure_text`.

---

## 13. RLS Policy Summary

| Table                                                                                     | Read                                                                | Write                                                            |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `problems`, `localities`, `solution_templates`, `government_schemes`, `missions` (public) | Anyone where `is_public` and not deleted                            | Owner / org member with right role / Saathi for locality         |
| `profiles`                                                                                | Owner + anyone where `is_public`                                    | Owner only                                                       |
| `votes`, `follows`                                                                        | Owner                                                               | Owner                                                            |
| `transactions`, `wallets`, `subscriptions`                                                | Owner + platform admin                                              | Stored proc only (no direct writes)                              |
| `donation_referrals`                                                                      | Owner (`donor_profile_id`) + platform admin + mission Change Leader | Stored proc only (webhook handler)                               |
| `ai_interactions`, `ai_suggestions`                                                       | Owner + platform admin                                              | Agent identity → `ai_*` tables only; no domain table writes ever |
| `activity_events`                                                                         | Anyone where the subject is public                                  | INSERT via stored proc; no UPDATE / DELETE                       |

Every policy has negative tests: an unauthenticated or wrong-role user
must fail each forbidden operation.

---

## 14. Indexing Notes

- `GIN(tsv)` on every searchable table.
- `GIST(center)` / `GIST(boundary)` on `localities` for spatial lookups.
- `GIST(path)` on `localities` for `ltree` ancestry queries.
- Compound index on `follows(subject_type, subject_id)` and
  `(profile_id, subject_type)`.
- Compound on `activity_events(subject_type, subject_id, occurred_at
desc)` for feeds.
- `ivfflat (vector vector_cosine_ops) with (lists = 100)` on
  `embeddings.vector`; partial indexes per `subject_type` once we exceed
  500k rows.
- Compound on `embeddings(subject_type, subject_id, model)` for the
  unique constraint and lookups.

---

## 15. Outstanding Data Questions

1. Locality hierarchy — closure table vs `ltree` — leaning `ltree`.
2. Should `organizations` and `ngos` be one table with a `kind` column
   or separate? Leaning `organizations` with a `is_ngo` flag + `ngos`
   as a 1:1 extension for donation-specific fields.
3. How aggressively to pre-translate user-generated content vs. on-read.
4. Storage of evidence (photos, docs) per task — Supabase Storage is
   fine; confirm quota limits.
