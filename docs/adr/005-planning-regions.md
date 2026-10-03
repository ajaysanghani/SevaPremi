# ADR 005 — Planning Regions (NCR / MMR / metro overlays)

> **Status:** Accepted · 11 May 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 001 — Location Layers](001-location-layers.md), [ADR 004 — Location Layers v2: renames + map-tech alignment](004-location-layers-v2-renames.md)

## Context

The 9 Location Layers (ADR 001, relabelled in ADR 004) handle the _tree_ of admin geography: every locality has exactly one parent at the next layer up. That works for ~99% of Indian places. It does not work for **statutory planning regions** — entities like the National Capital Region (NCR) or the Mumbai Metropolitan Region (MMR) that:

- Cross administrative parents (NCR spans Delhi NCT + 14 districts across 3 other states).
- Have their own statutory authority, governance, and budgets (NCRPB, MMRDA, BMRDA, CMDA, KMDA, HMDA, …).
- Are real places people talk about, share, and filter by ("MMR property rates", "I live in NCR").
- Have boundaries that can change (NCR has been formally expanded multiple times since 1985).

Forcing them into the layer tree creates two impossible choices:

1. **Assign NCR to "Macro Region" (layer 8).** Pollutes the cultural-belt meaning ("Western India", "North-East India" are not statutory planning entities) and demotes the fact that NCR has actual integrated transport, planning, and law.

2. **Insert a 10th layer between District and State for MMR-style entities.** Breaks the universality argument that holds rural / semi-urban / metro pilots together — rural India has no equivalent of a Metropolitan Region.

Neither is acceptable. The 9 layers are the human axis; planning regions are a parallel concept that overlays the tree without joining it.

## Decision

Introduce a sidecar concept called **Planning Region** with its own table, its own URL namespace, and an M:N link to localities. Planning regions are _overlays_ — they are _not_ layers, they are _not_ parents, and they do _not_ appear in `localities.layer`.

### Schema

```sql
CREATE TABLE planning_regions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                text NOT NULL UNIQUE,
  -- short slug: 'ncr', 'mmr', 'bmrda', 'cmda', 'kmda', 'hmda', 'cidco'
  name                text NOT NULL,
  -- full name: 'National Capital Region', 'Mumbai Metropolitan Region'
  authority           text,
  -- statutory body: 'NCRPB', 'MMRDA', 'BMRDA', 'CMDA', 'KMDA', 'HMDA'
  established_at      date,
  -- date the planning entity was constituted by statute
  geom                geography(MULTIPOLYGON, 4326),
  -- statutory boundary; computed from constituent localities if not stored
  primary_state_id    uuid REFERENCES localities(id),
  -- non-null when the region sits within one state (MMR); null when multi-state (NCR)
  cross_border        boolean NOT NULL DEFAULT false,
  -- true if the region's authority crosses state lines (NCR = true; MMR = false)
  metadata            jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- statute reference, transport authority, plan documents, etc.
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE locality_planning_regions (
  locality_id          uuid NOT NULL REFERENCES localities(id) ON DELETE CASCADE,
  planning_region_id   uuid NOT NULL REFERENCES planning_regions(id) ON DELETE CASCADE,
  inclusion            text NOT NULL
                       CHECK (inclusion IN ('full', 'partial')),
  -- 'full' = entire locality is inside the planning region's geom
  -- 'partial' = locality straddles the boundary (e.g. an outer suburb half-inside MMR)
  added_at             timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (locality_id, planning_region_id)
);

CREATE INDEX ON locality_planning_regions (planning_region_id);
```

### RLS

Both tables are **read-public, write-editorial-only** (mirrors `localities` policy):

```sql
ALTER TABLE planning_regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE locality_planning_regions ENABLE ROW LEVEL SECURITY;

CREATE POLICY pr_public_read    ON planning_regions          FOR SELECT USING (true);
CREATE POLICY lpr_public_read   ON locality_planning_regions FOR SELECT USING (true);
CREATE POLICY pr_editorial_w    ON planning_regions          FOR ALL    USING (is_editorial(auth.uid())) WITH CHECK (is_editorial(auth.uid()));
CREATE POLICY lpr_editorial_w   ON locality_planning_regions FOR ALL    USING (is_editorial(auth.uid())) WITH CHECK (is_editorial(auth.uid()));
```

Negative tests live in `supabase/tests/p2_planning_regions_test.sql`.

### URL namespace

Planning regions get their own top-level route. They do _not_ live under `/localities/` because they don't fit the canonical path tree from [ADR 002](002-locality-canonical-paths.md):

```
/[locale]/regions/ncr
/[locale]/regions/mmr
/[locale]/regions/bmrda
/[locale]/regions/hmda
```

Single-segment slug, globally unique (the `planning_regions.slug UNIQUE` constraint). No disambiguation needed — there is exactly one NCR, one MMR.

### Picker behaviour

When a user's active locality belongs to one or more planning regions, the picker chrome adds a secondary chip group below the layer breadcrumb:

```
Showing: Bandra West · Locality
Also in: MMR
```

`Also in:` is non-clickable in display mode; clicking the chip filters the feed by _that planning region_ instead of the locality, re-rendering as:

```
Showing: MMR · Planning Region
```

The picker UI puts planning regions visually distinct from the 9 layers — different chip colour, different icon — so users don't confuse them with admin parents.

### Map rendering

Planning regions render as a **toggleable overlay** on the map, not as a base layer:

- Translucent boundary line (~2px stroke, 30% opacity fill).
- Labelled at viewport-appropriate zoom.
- Tapping the boundary surfaces a card with name + authority + "View region" link.
- Switching off the overlay returns the map to its layer-based rendering.

This matches how Google Maps, OpenStreetMap, and most government planning portals already handle these entities — as overlays, not as polygons you drill into.

OSM tagging convention agrees:

| Entity                  | OSM tag                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| NCR                     | `boundary=political`, `political_division=national_capital_region` |
| MMR                     | `boundary=metropolitan`                                            |
| BMRDA, CMDA, KMDA, HMDA | `boundary=metropolitan` + `authority=<body>`                       |

None are tagged `boundary=administrative` (which would put them in `admin_level`). The schema follows the same logic — they are not in the layer enum because OSM itself does not put them in `admin_level`.

## Seed set (P2.x)

Initial seed covers the six major Indian planning regions:

| Slug    | Name                          | Authority | Cross-border | Constituent layers                                                           |
| ------- | ----------------------------- | --------- | ------------ | ---------------------------------------------------------------------------- |
| `ncr`   | National Capital Region       | NCRPB     | true         | Delhi NCT + 14 districts across HR / UP / RJ                                 |
| `mmr`   | Mumbai Metropolitan Region    | MMRDA     | false        | 5 districts in Maharashtra (Mumbai, Mumbai Suburban, Thane, Palghar, Raigad) |
| `bmrda` | Bengaluru Metropolitan Region | BMRDA     | false        | Bengaluru Urban + Bengaluru Rural + Ramanagara                               |
| `cmda`  | Chennai Metropolitan Area     | CMDA      | false        | Chennai + parts of Tiruvallur + Kanchipuram + Chengalpattu                   |
| `kmda`  | Kolkata Metropolitan Area     | KMDA      | false        | Kolkata + Howrah + parts of North & South 24 Parganas + Hooghly + Nadia      |
| `hmda`  | Hyderabad Metropolitan Region | HMDA      | false        | Hyderabad + parts of Rangareddy + Medchal + Sangareddy                       |

The seed file is `packages/db/src/seed/planning-regions.ts`, idempotent on `slug` per CLAUDE.md's seed convention. `locality_planning_regions` rows are seeded only for pilot localities already in the DB; the rest of the M:N table populates as locality polygons get seeded in P2.2.

## Worked examples — where do NCR and MMR sit?

### A Bandra West problem (urban, Mumbai)

```
Country         India
Macro Region    Western India
State           Maharashtra
District        Mumbai Suburban
City            Mumbai
Sub-Region      Western Suburbs
Area Cluster    H-West Ward belt
Locality        Bandra West
Neighbourhood   Pali Hill

Planning Regions  MMR (full inclusion)
```

The locality has _one_ canonical path through the 9 layers. It is _also in_ MMR — but MMR is not on the path; it's an overlay. A query like "show me all problems in MMR" walks `locality_planning_regions` to find every locality inside MMR's geom, then unions their problems. Bandra West appears in both "Mumbai" queries and "MMR" queries — same row, two different lenses.

### A Gurugram problem (NCR — cross-state)

```
Country         India
Macro Region    North India
State           Haryana
District        Gurugram
City            Gurugram
Sub-Region      Cyber City (or DLF Phase 4)
Area Cluster    MG Road belt
Locality        DLF Phase 1
Neighbourhood   U Block

Planning Regions  NCR (full inclusion)
```

Same shape. NCR's `cross_border=true` is the only signal that this overlay spans state lines. The locality's path stays clean (entirely within Haryana); the NCR membership is a separate fact.

## Why not the alternatives

| Pattern                                                        | Why rejected                                                                                                                                                                                      |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Add a 10th layer** ("Metropolitan Region")                   | Breaks universality — rural pilots have no equivalent. Also conflates statutory (MMR) with non-statutory (a planner's "Bengaluru metro area").                                                    |
| **Reuse Macro Region for NCR** (and skip MMR)                  | NCR is multi-state, fits the Macro Region shape — but pollutes the cultural-belt semantic that Macro Region carries ("Western India" ≠ "NCR"). And MMR still has nowhere to go.                   |
| **Tag column on `localities` instead of a sidecar table**      | Doesn't carry the planning region's own geometry, authority, or metadata. Every query has to denormalise.                                                                                         |
| **Just use `locality_relations.also_in`** (from ADR 001 / 002) | `locality_relations` is a DAG between _localities_, not localities ↔ separate entities. Stuffing NCR in as a "locality" of layer = "macro_region" loops back to the Macro Region pollution above. |
| **Roll into `locality_disambiguations`** (from ADR 002)        | That table answers "which place did the user mean?" — a routing concern. Planning regions are a first-class product concept. Different table, different purpose.                                  |

## Consequences

### Positive

- **9 layers stay clean.** The universal argument from ADR 001 survives intact.
- **One mechanism for every metro authority.** NCR, MMR, BMRDA, CMDA, KMDA, HMDA, CIDCO, and any future addition all use the same table — no schema change per region.
- **Cross-state and single-state cases use the same path.** `cross_border` flag distinguishes them at query time, not at schema time.
- **`locality_id` stays the universal join key.** All FKs on `posts`, `stakeholders`, etc. continue to point at `localities`. Planning regions ride on top via the M:N table.
- **Statutory governance is first-class.** Authority column makes it explicit that NCRPB / MMRDA / etc. are real bodies a user could file a grievance with, not folk geography.
- **Investor pitch.** _"We don't pretend metro regions are layers — we model them as the governance overlays they actually are."_ Defensible answer to anyone who has lived in Mumbai or Delhi.

### Negative

- **One more concept to teach.** Adds a `<HelpAnchor slug="planning-region">` to the help system. One paragraph, one article — small footprint.
- **M:N maintenance.** When a locality polygon is updated in P2.2, `locality_planning_regions` rows for every overlapping planning region need recomputing. Mitigation: trigger on `localities` UPDATE recomputes membership via `ST_Intersects`.
- **`geom` storage on `planning_regions` is heavy.** NCR's multipolygon is ~600 KB. Mitigation: store gzipped if size becomes a concern, or compute on demand from constituent locality unions (slower but no storage cost).

### Neutral

- **Sitemap grows by 6+ URLs.** Trivial at the scale we'll hit before P3.0.
- **Some users will conflate Macro Region with Planning Region** despite the UI distinction. Help article + chip styling are the mitigation; same pattern as Reactions vs Endorsements.

## Implementation gating

| Phase    | Work                                                                                                                                                                                                                                    | Depends on                                                                      |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **P2.x** | Migration adding `planning_regions` + `locality_planning_regions` tables + RLS + negative tests + idempotent seed for the 6 regions above.                                                                                              | P2.2 (so `localities.path` exists for the seed loader to resolve constituents). |
| **P2.x** | `/[locale]/regions/<slug>` route — reuses the P2.11 locality-hub layout against `planning_regions`. Adds `BreadcrumbList` JSON-LD with state-level breadcrumbs for single-state regions, omits the breadcrumb for cross-border regions. | The migration above.                                                            |
| **P2.x** | `<LocationPicker>` v2 — adds the "Also in:" chip group when the active locality has rows in `locality_planning_regions`.                                                                                                                | The migration above.                                                            |
| **P2.x** | Map overlay layer — toggleable, renders `planning_regions.geom` as a translucent boundary.                                                                                                                                              | The migration above + the map-tile integration (whenever it lands).             |
| **P1.7** | Help article `planning-region` + `<HelpAnchor>` slug.                                                                                                                                                                                   | Help-articles seed already exists.                                              |

Each row lands as its own PR. None are urgent — there is no shipped feature today that fails without planning regions. They unblock the "filter by MMR" UX which is a P3.0-era nicety, not a P2 launch blocker.

## References

- [ADR 001 — Location Layers](001-location-layers.md) — the 9 layers stay clean by NOT absorbing planning regions.
- [ADR 004 — Location Layers v2: renames + map-tech alignment](004-location-layers-v2-renames.md) — locks Sub-Region to "sub-city only" so NCR doesn't have to fit there.
- [ADR 002 — Locality canonical paths](002-locality-canonical-paths.md) — explains why planning regions don't live under `/localities/`.
- NCRPB statute: National Capital Region Planning Board Act 1985.
- MMRDA statute: Mumbai Metropolitan Region Development Authority Act 1974.
- OSM `boundary=metropolitan` convention: https://wiki.openstreetmap.org/wiki/Tag:boundary%3Dmetropolitan
