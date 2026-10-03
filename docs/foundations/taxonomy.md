# Taxonomy — Categories & Tags

## Purpose

Two-axis taxonomy that every content type anchors to. **Categories** are a curated hierarchy (editorial). **Tags** are flat keywords (open contribution). Each entity carries one primary category and any number of tags.

## Owns

- `categories` (slug, label, parent_id, color, icon)
- `tags` (slug, label, usage_count)
- `entity_categories`, `entity_tags` (polymorphic links)
- `topic_clusters` (editorial groupings for analytics)

## Tables (v2 cluster 6)

See [db-v2/tables.md](../db-v2/tables.md). 6 create-now tables.

## Contract

- Every problem / mission / story / circle / event has one primary `category_id`.
- Tags are unlimited; user-suggested but normalized server-side (lowercase, hyphen).
- The 41-category master catalog (from P2.3) is editorial-curated; new categories require editorial action.
- Public pages `/categories/<slug>` and `/tags/<slug>` are first-class with their own SEO (sitemap, JSON-LD, OG).

## Used by

- Every content surface
- [community/seva-categories-tags.md](../community/seva-categories-tags.md) for listing pages
- Matching Engine (persona × category preference)
- Search FTS (boosts category matches over generic tag matches)

## Operator-tunable values

- Category catalog (editorial in `categories` table)
- Tag normalization rules (regex in `system_config`)

## Open questions

- None blocking.
