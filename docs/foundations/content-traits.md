# Content Traits

## Purpose

A design reference for SevaPremi entity tables. Originally written as a strict contract;
**updated 12 Jun 2026 to reflect v2 reality**: no entity table implements the 17-column header
verbatim, and no shipped table uses the `entity_status` enum — each table uses a bespoke
`text NOT NULL CHECK (status IN (...))` constraint. DB v2 is frozen until 2027-05 so the
schema will not move; this doc describes what we have, not what we aspired to.

The content below remains useful as:

1. A **design guide** for new tables (use as much of the 17-column pattern as fits).
2. The canonical source for **polymorphic accessories** (§4) — those tables are used verbatim.
3. The **fold map** (§8) — which units share a table, which stay distinct.

If you're adding a new unit table, draw from this doc but do not treat it as a rigid checklist.
Check the actual migration for the closest existing peer table instead.

## 1. 17-column family pattern (convention, not a verbatim contract)

The original v1 design specified 17 columns in a strict order. In practice, v2 entity tables
share a **family resemblance**: most columns appear in most tables, but the exact set, naming,
and types vary by domain.

### Near-universal (present in almost every entity table)

| Column       | Typical type                                        | Notes                                         |
| ------------ | --------------------------------------------------- | --------------------------------------------- |
| `id`         | `uuid PK DEFAULT gen_random_uuid()`                 |                                               |
| `created_at` | `timestamptz NOT NULL DEFAULT now()`                |                                               |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()`                | Trigger-maintained via `set_updated_at()`     |
| `created_by` | `uuid NULL REFERENCES auth.users(id)`               | NULL = editorial-seeded / system              |
| `status`     | `text NOT NULL` + bespoke `CHECK (status IN (...))` | Values differ per table — see §2 below        |
| `deleted_at` | `timestamptz NULL`                                  | Soft delete; RLS filters `deleted_at IS NULL` |

### Common in content-oriented tables (not universal)

| Column                           | Notes                                                                 |
| -------------------------------- | --------------------------------------------------------------------- |
| `slug`                           | `text NOT NULL UNIQUE` — present in content, action_circles, missions |
| `title` / `name`                 | v1 used `title`; v2 circle/mission tables use `name`                  |
| `description` / `description_md` | v2 tables lean toward `description_md` (markdown)                     |
| `locality_id`                    | `uuid REFERENCES localities(id)` — present where geo matters          |
| `search_tsv`                     | `tsvector GENERATED ALWAYS AS (...) STORED` — FTS over title + body   |

### Absent or restructured in v2

| v1 column             | v2 reality                                                                           |
| --------------------- | ------------------------------------------------------------------------------------ |
| `cover_attachment_id` | Replaced by a storage triple (`cover_key`, `cover_bucket`, `cover_visibility`) in v2 |
| `updated_by`          | Rare; only where editorial-on-user-content audit is needed                           |
| `primary_category_id` | Present in content; absent in circles/missions (categories via `entity_categories`)  |
| `published_at`        | Present in content; circles/missions use `created_at` + `status`                     |
| `expires_at`          | Present in content; not in circles                                                   |
| `archived_at`         | Present in content; circles encode this via `status='archived'`                      |

### `search_tsv` definition (copy-paste for new tables)

```sql
search_tsv tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('simple', coalesce(description, '')), 'B')
) STORED
```

`'simple'` not `'english'` — multi-lingual-aware even while i18n is postponed.

## 2. Per-entity status values (v2 reality)

No shipped table uses the `entity_status` enum. Every table uses a bespoke
`text NOT NULL DEFAULT '<initial>' CHECK (status IN (...))`. The Drizzle helper in §9
still references `entityStatus` for convenience in green-field code, but it is not
enforced by any live migration.

| Entity table                 | Status values                                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `content` (posts cluster)    | No `status` column — uses `moderation_state` ('visible','under_review','hidden','removed') + `visibility` ('public','unlisted','private') |
| `problem_details`            | 'reported', 'acknowledged', 'in_progress', 'resolved', 'archived'                                                                         |
| `solution_blueprint_details` | 'draft', 'in_review', 'active', 'rejected', 'archived'                                                                                    |
| `action_circles`             | 'draft', 'recruiting', 'running', 'completed', 'archived', 'stalled'                                                                      |
| `missions`                   | 'draft', 'active', 'stalled', 'completed', 'archived'                                                                                     |
| `events`                     | 'scheduled', 'cancelled', 'completed', 'postponed'                                                                                        |
| `local_circles`              | Uses `is_active boolean` (no status text column)                                                                                          |
| `local_circle_meetups`       | 'scheduled', 'cancelled', 'completed'                                                                                                     |
| `tags`                       | 'suggested', 'approved', 'deprecated', 'replaced'                                                                                         |
| `saathi_applications`        | 'submitted', 'under_review', 'approved', 'rejected', 'withdrawn', 'completion_requested', 'completed', 'expired'                          |

When adding a new table, define a status CHECK inline with the domain vocabulary.
Do not reference `entity_status` — that enum is not created in any live migration.

## 3. Taxonomy — three layers

### Layer 1: Cross-unit `categories` (hierarchical)

The 41-category master catalog. Editorial-curated. Powers cross-unit discovery ("show me
everything about water in my locality").

```sql
CREATE TABLE categories (
  id          serial PRIMARY KEY,
  slug        text UNIQUE NOT NULL,
  label       text NOT NULL,
  parent_id   int NULL REFERENCES categories(id),
  depth       smallint NOT NULL DEFAULT 0,
  path        ltree NULL,                              -- 'environment.water.rivers'
  icon        text NULL,
  color       text NULL,
  applies_to  text[] NOT NULL DEFAULT '{problem,event,course,product,yatra,story,mission}'
);
```

- **Hierarchy** = adjacency list (`parent_id`) + materialized `path` via `ltree` for fast
  ancestor queries (`WHERE path <@ 'environment'`).
- **`applies_to[]`** lets editorial scope a category to certain units only.
- **On the unit row**: `primary_category_id` (one main, where present — not all tables have it).
- **Additional categories**: polymorphic `entity_categories` (many-to-many) — see §4.

### Layer 2: Polymorphic `tags` (open keywords)

```sql
CREATE TABLE entity_tags (
  entity_type text NOT NULL,
  entity_id   uuid NOT NULL,
  tag_id      int  NOT NULL REFERENCES tags(id),
  added_by    uuid NULL REFERENCES auth.users(id),
  added_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (entity_type, entity_id, tag_id)
);
```

### Layer 3: Per-unit `*_kinds` lookup tables

Operational sub-types — different concern from cross-unit causes. Each unit's operating team
owns its own taxonomy. See the original unit docs for each `*_kinds` table shape.

## 4. Polymorphic accessory tables

All polymorphic accessories key on `(entity_type, entity_id)`. These tables exist verbatim
in the v2 schema — unlike the header, this section accurately reflects reality.

| Table                                                                          | Purpose                                                                     |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `entity_categories(entity_type, entity_id, category_id)`                       | Additional cross-unit categories beyond primary                             |
| `entity_tags(entity_type, entity_id, tag_id)`                                  | Open keywords                                                               |
| `media(entity_type, entity_id, bucket, key, visibility, mime_type, …)`         | Media + documents (v2 rename of `attachments`)                              |
| `reactions(entity_type, entity_id, user_id, kind)`                             | Lightweight signals (like / verify / save / share)                          |
| `comments(commentable_type, commentable_id, body, author_id, …)`               | Threaded comments (flat + 1 reply level)                                    |
| `endorsements(entity_type, entity_id, user_id, kind, weight, evidence_url, …)` | Heavy weighted signals (validate / verify_local / amplify / fund_committed) |
| `entity_stakeholders(entity_type, entity_id, stakeholder_id, role, …)`         | Polymorphic stakeholder membership                                          |
| `impact_metrics(entity_type, entity_id, metric_key, value, …)`                 | Quantified outcome tracking                                                 |
| `stage_transitions(entity_type, entity_id, from_stage, to_stage, …)`           | Audit trail for lifecycle stage changes                                     |

### `entity_type` values with full polymorphic peer status

The following values appear in every CHECK-gated polymorphic column (see ADR 006 for the
`mission` addition):

`problem` · `idea` · `solution_blueprint` · `story` · `inspiration` · `action_circle` ·
`mission` · `event` · `product` · `course` · `yatra` · `organization` · `local_circle`

`reactions.entity_type`, `flags.entity_type`, `moderation_actions.entity_type` carry **no
CHECK** — they accept any text value.

## 5. Standard public-read filter

Every public listing query and every public-read RLS policy includes the equivalent of:

```sql
WHERE deleted_at IS NULL
  -- plus the table's own "is published" condition, which varies:
  -- content:          moderation_state = 'visible' AND visibility = 'public'
  -- action_circles:   status = 'running'
  -- missions:         status = 'active'
  -- events:           status = 'scheduled'
  -- local_circles:    is_active = true
```

There is no universal single-column filter. Match the pattern of the nearest existing table.

### Default RLS template (adapt per table)

```sql
-- Public read
CREATE POLICY "<unit>_public_read" ON <unit_table>
  FOR SELECT
  USING (deleted_at IS NULL AND <table-specific published condition>);

-- Owner read
CREATE POLICY "<unit>_owner_read" ON <unit_table>
  FOR SELECT
  USING (created_by = auth.uid());

-- Admin read
CREATE POLICY "<unit>_admin_read" ON <unit_table>
  FOR SELECT
  USING (public.can_moderate());
```

## 6. `content_search` UNION view

Cross-unit discovery — `/api/search`, "Near You" feed, locality hub stitches.
One `SELECT` branch per shipped entity type, all normalized to:
`(kind text, id uuid, title text, description text, locality_id uuid, primary_category_id int, search_tsv tsvector)`.

Note: `content` rows use `author_id` not `created_by`, and expose `type` as `kind`.

FTS index per table on `search_tsv` (`USING GIN (search_tsv)`).

## 7. `<ContentListShell>` filter contract

Shared listing UI in `packages/ui`. Consumed by every `/[unit]` and `/admin/[unit]` route.

```ts
type ContentListShellProps = {
  entityType: EntityType;
  fetcher: (filters: ContentListFilters) => Promise<ContentListResult>;
  sharedFilters?: {
    locality?: boolean;
    primaryCategory?: boolean;
    tags?: boolean;
    freeText?: boolean;
  };
  unitFilters?: ReactNode;
  resultRenderer: (row: ContentRow) => ReactNode;
  emptyState: ReactNode; // persona-shaped per hard rule 11
  personas: Persona[]; // hard rule 11 export
};
```

## 8. Unit fold map — which units share a table, which stay distinct

| Unit pair                                             | Decision           | Table                           | Discriminator                                                                     |
| ----------------------------------------------------- | ------------------ | ------------------------------- | --------------------------------------------------------------------------------- |
| SevaMilan + Webinars                                  | **Fold**           | `events`                        | `event_kind_slug` + `is_online boolean`                                           |
| SevaKendra + SevaShop (ex-EcoBazaar)                  | **Fold**           | `products`                      | `product_kind_slug` + `origin_kind` + `fulfillment_kind`                          |
| Problems + Ideas + Templates + Inspirations + Stories | **Already folded** | `content` (v2 cluster 4)        | `type` CHECK ('problem','idea','solution_blueprint','story','inspiration','news') |
| SwaVikas courses                                      | **Distinct**       | `courses`                       | Multi-lesson, cohort lifecycle                                                    |
| SevaYatra                                             | **Distinct**       | `yatras`                        | Itinerary + capacity + safety semantics                                           |
| SevaMentor (profile)                                  | **Distinct**       | `mentor_profiles`               | Relationship-shaped, not content-shaped                                           |
| SevaMissions                                          | **Distinct**       | `missions`                      | Strategic aggregator; not a content row                                           |
| Action Circles                                        | **Distinct**       | `action_circles` (v2 cluster 8) | Group-shaped                                                                      |
| Local Circles                                         | **Distinct**       | `local_circles` (v2 cluster 9)  | Geographic group-shaped                                                           |
| Organizations                                         | **Distinct**       | `stakeholders` (v2 cluster 7)   | Long-lived entity with branches                                                   |

## 9. Drizzle helper reference

The `packages/db/src/schema/_shared/content-traits.ts` helper spreads common columns via
`contentTraits`. It references `entityStatus` — a convenience enum that matches the original
v1 intent. **No live migration actually creates this enum.** Shipped tables use inline `text`

- `CHECK` constraints.

Use the helper for new tables if it fits; otherwise define status inline with domain vocabulary.

```ts
// packages/db/src/schema/_shared/content-traits.ts
// entityStatus is a helper enum; NOT present in the live DB.
// Shipped tables override status with their own bespoke text CHECK.
export const entityStatus = pgEnum('entity_status', [
  'draft',
  'pending_review',
  'published',
  'archived',
  'deleted',
]);

export const contentTraits = {
  /* id, created_at, updated_at, created_by, … */
};
```

## References

- Every unit doc in [docs/units/](../units/)
- [foundations/taxonomy.md](./taxonomy.md) — categories + tags
- [foundations/search.md](./search.md) — `content_search` view + FTS
- [foundations/identity-roles.md](./identity-roles.md) — `can_moderate()` definition
- [adr/006-missions-first-class-entity.md](../adr/006-missions-first-class-entity.md) — polymorphic peer list
- [adr/010-definer-views.md](../adr/010-definer-views.md) — why certain views are SECURITY DEFINER
