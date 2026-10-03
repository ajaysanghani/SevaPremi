# Location Classification

## Purpose

The [geo-localities](geo-localities.md) `layer` hierarchy (ADR 016) answers
**where** a locality sits in the administrative tree. This layer answers
**what kind of place it is** — population scale, dominant economies, terrain,
official designations, climate risk, and a one-word archetype — so the
Matching Engine, directory facets, and problem-entry coaching copy can be
locality-kind-aware instead of one-size-fits-all. Plan of record:
[`.claude/plans/p4.1.1-location-classification-and-pilot-seeds.md`](../../.claude/plans/p4.1.1-location-classification-and-pilot-seeds.md).

## Owns

- `localities.metadata.classification` (jsonb) — the versioned
  `LocalityClassificationV1` object.
- `localities.archetype` (text) — the one-word composite archetype.

Both columns already existed, unused, since the v2 baseline. **Zero schema
change; no ADR.** Registry: `packages/validators/src/location-classification.ts`.

## The model — 6 dimensions + archetype

| Dimension         | Cardinality | Count | Notes                                                                          |
| ----------------- | ----------- | ----- | ------------------------------------------------------------------------------ |
| `population_band` | single      | 6     | Boundaries aligned to the 5 settlement scales (P4.17). Never stored as "tier". |
| `economies`       | multi ≤3    | 15    | Primary economy first.                                                         |
| `terrain`         | single      | 10    |                                                                                |
| `designations`    | multi       | 12    | Official statuses only. 2 are `sensitive: true`.                               |
| `climate_risks`   | multi       | 7     |                                                                                |
| `archetype`       | single      | 15    | Lives in `localities.archetype`, not inside `metadata`.                        |

`population_band`, `economies`, `terrain`, `designations`, and `climate_risks`
live inside `LocalityClassificationV1`:

```jsonc
// localities.metadata.classification
{
  "v": 1,
  "population_band": "1l-10l",
  "population_estimate": 145000,
  "population_year": 2011,
  "economies": ["pilgrimage-spiritual", "trade-commerce", "agriculture"],
  "terrain": "plains",
  "designations": ["pilgrimage-centre"],
  "climate_risks": ["drought-prone"],
  "economy_note": "Girivalam pilgrim economy",
  "classified_by": "seed",
  "classified_at": "2026-07-03",
}
```

Field names are **snake_case verbatim** — this is the on-disk jsonb shape,
queried directly by SQL, not a Drizzle-mapped column set.

### Derived, never stored

Three pure functions compute the founder note's "Settlement Size" dimension
and its 12-stage urbanization list without duplicating either as stored data:

- `bandFromEstimate(n)` — half-open population bands.
- `urbanRural(layer)` — urban / rural / mixed from `layer` alone.
- `settlementScale(layer, band)` — the public display label. Five values,
  population-only (P4.17):

  | Scale        | Population             | Seeded example            |
  | ------------ | ---------------------- | ------------------------- |
  | `Mega City`  | 1 crore+ (10 million+) | Mumbai                    |
  | `Large City` | 10 lakh – 1 crore      | Bengaluru · Pune          |
  | `Small City` | 1 lakh – 10 lakh       | Tiruvannamalai · Shillong |
  | `Town`       | 10,000 – 1 lakh        | Kohima · Dharamshala      |
  | `Village`    | under 10,000           | Auroville · Khonoma       |

  `layer` is consulted **only** when no `population_band` is recorded. Every
  band boundary is a scale boundary, so the mapping is a pure fold — a place's
  size is decided by how many people live there, not by what an administrator
  calls it. `SETTLEMENT_SCALE_RANGES` carries the display ranges and
  `SETTLEMENT_SCALE_SLUGS` the URL/facet slugs.

A fourth, `classificationFor(chain)`, is a pure path-walk **contract**: given
a locality's self-first ancestor chain (fetched by the caller — this module
does no DB I/O), it returns the nearest ancestor (inclusive of self) that
carries a classification. This backs the application rule below.

## Application rules

- **`settlement`-class nodes** (`metro_city`/`city`/`town`/`village`): full
  classification expected.
- **`subdivision`-class nodes**: light — `population_band` and/or `archetype`
  only; otherwise inherit from the nearest classified ancestor via
  `classificationFor`.
- **`district`**: `designations` + `climate_risks` only (e.g. an
  aspirational-district status is a district property, not a city one).
- **Other admin layers + local bodies**: none.

These are enforced by the seed validator (every object is parsed through
`LocalityClassificationV1Schema` at seed build time, failing loudly on a
parse error) and advisory for future editorial classification.

## Storage decision

`metadata.classification` jsonb + `archetype` text, not new columns, not
`entity_tags`. Full comparison and rationale in plan §5. Summary:

- New columns per dimension → rejected: v2 freeze means an ADR for cosmetics,
  and the model will keep evolving during the pilot.
- Tags via `entity_tags` (`geo:` namespace) → rejected for now: `'locality'`
  isn't an allowed `entity_type`; widening the CHECK is ADR-class work.
- New `locality_attributes` table → rejected: a new table inside the freeze
  for what jsonb already does.

**Content taxonomy and place classification stay separate systems.**
Categories/tags (existing tables) describe _content_; `metadata.classification`
describes _places_. `tourism` may legitimately exist in both — as a place
economy and as a problem tag — they are different facts.

## Promotion path

If P4.2 directory facets outgrow jsonb query performance, values promote to
`geo:*` tags via `entity_tags` (after the `entity_type` CHECK widen, which is
its own ADR) — the data migrates mechanically out of `metadata.classification`.
Until then, an additive GIN expression index is the scaling lever:

```sql
create index localities_classification_gin_idx on localities
  using gin ((metadata->'classification'));
```

## Sensitive designations

`tribal-scheduled-area` and `sixth-schedule-area` are constitutional/legal
statuses of **areas**, not people-attributes. The registry marks them
`sensitive: true`; the model stores **no demographic composition data, ever**
(no religion/caste/tribe percentages). Rendering policy: neutral display only
(plain badge, no filter/link) until an explicit product decision. See
`isSensitiveDesignation()` in the registry.

## Affinity registry

`apps/web/lib/locality-affinity.ts` maps each of the 15 archetypes to
starter `categorySlugs` / `tagSlugs` — the "recommend problems by location
kind" engine input (plan §6). Ships now; wired into problem-entry suggestions
and directory facets in P4.2.

## Used by

- [community/problems-solutions-stories.md](../community/problems-solutions-stories.md) —
  problem-entry "common problems here" (archetype-aware, extends the P4.1
  rank-adjacency catalogue).
- Locality hub (`/[locale]/localities/<slug>`) — header badge strip
  (`settlementScale` · archetype label · top economies · designations).
- P4.2 directory facets (drill-down by economy/terrain/designation).

## Non-goals

No LGD bulk import. No stored "development stage" or "tier". No demographic
composition data. No auto/AI classification outside `ai_suggestions` +
human-accept (hard rule 3 — `classified_by` anticipates this). No metering,
no i18n catalogs.
