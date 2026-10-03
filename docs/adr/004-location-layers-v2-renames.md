# ADR 004 — Location Layers v2: renames + map-tech alignment

> **Status:** Accepted · 11 May 2026
> **Decided by:** Ajay (founder)
> **Amends:** [ADR 001 — Location Layers](001-location-layers.md) (the 9-layer structure is preserved; three labels and one column change)
> **Companion:** [ADR 005 — Planning Regions](005-planning-regions.md) (handles NCR / MMR / metro overlays that don't fit the layer tree)

## Context

ADR 001 locked the 9-layer human-centric geography ("Location Layers") on 07 May 2026. In the four days that followed, three problems surfaced that don't change the structure but do change the labels:

1. **"Nearby" is the only adjective in a noun list.** It is defined relative to the viewer ("near _me_") rather than as a place. It cannot be drawn on a map without a circle-around-user hack, can't be linked, can't be shared. Every other layer is a thing that exists whether or not you are standing in it.

2. **"Region" sits both above _and_ below "City" in ADR 001's own examples.** "Western Suburbs" is _inside_ Mumbai (sub-city). "NCR" _contains_ Delhi (super-city). The layer cannot mean both. Users cannot build a stable mental model from a contradictory definition, and the picker can't render a coherent breadcrumb.

3. **"Zone" is the most-overloaded word in Indian English.** Postal zone, railway zone, police zone, RBI zone, sales zone, court zone — none of which match the ADR 001 meaning ("Western India / North-East India"). The HelpAnchor can explain it, but the cognitive load is unjustified when a clearer label exists.

Separately, the layers were specified without referencing the polygon vocabulary used by OpenStreetMap, Google Places, and Mapbox. When SevaPremi integrates a map provider — for geocoding, reverse-lookup, drawing locality boundaries, or rendering a tile layer — the layer enum has to bridge to those vendors' admin tags. ADR 001 didn't capture that bridge.

## Decision

Apply three label renames to the 9-layer enum, lock the semantic for the renamed Sub-Region, and add one column (`osm_admin_level`) to `localities` so the human axis (`layer`) and machine axis (OSM tag) live side-by-side.

### The 9 layers — canonical labels (v2)

| #   | Layer (display)   | Code id         | OSM admin_level | Purpose                 | Universal meaning                              |
| --- | ----------------- | --------------- | --------------- | ----------------------- | ---------------------------------------------- |
| 1   | **Neighbourhood** | `neighbourhood` | 11              | Action                  | The walkable unit you'd cross in 10–15 minutes |
| 2   | **Locality**      | `locality`      | 10              | Identity                | The place you say you're from                  |
| 3   | **Area Cluster**  | `area_cluster`  | 7               | Collaboration           | Connected nearby communities sharing resources |
| 4   | **Sub-Region**    | `sub_region`    | —               | Sub-city coordination   | Named slice _inside_ a city or metro           |
| 5   | **City**          | `city`          | 8               | Urban / economic anchor | Main service & commerce centre                 |
| 6   | **District**      | `district`      | 6               | Administration          | Official district authority                    |
| 7   | **State**         | `state`         | 4               | Policy & culture        | State identity / governance                    |
| 8   | **Macro Region**  | `macro_region`  | —               | Macro geography         | Multi-state cultural / geographic belt         |
| 9   | **Country**       | `country`       | 2               | National context        | Nation                                         |

### Three label renames

| ADR 001 label | ADR 004 label     | Code id change             |
| ------------- | ----------------- | -------------------------- |
| Nearby        | **Neighbourhood** | `nearby` → `neighbourhood` |
| Region        | **Sub-Region**    | `region` → `sub_region`    |
| Zone          | **Macro Region**  | `zone` → `macro_region`    |

### Locked semantic for Sub-Region

**Sub-Region is strictly _inside_ a City.** Examples: Western Suburbs, South Mumbai, North Bengaluru. NCR-style super-city or multi-state groupings are **not** Sub-Regions — they live in `planning_regions` per [ADR 005](005-planning-regions.md).

This removes the contradiction in ADR 001's own example table without losing either use case: the sub-city slices stay in the layer enum; the super-city overlays move to a sidecar designed for them.

### New column on `localities`

```sql
ALTER TABLE localities
  ADD COLUMN osm_admin_level smallint;
COMMENT ON COLUMN localities.osm_admin_level IS
  'OpenStreetMap boundary admin_level (2 country .. 11 neighbourhood). NULL for layers without a standard polygon (sub_region, macro_region). Used by geocoding pipelines; never shown in UI.';
```

The values come from the table above. `sub_region` and `macro_region` carry NULL because no standard OSM polygon exists for them — those layers are curated multipolygon unions, not admin entities.

### Code-level enum (canonical, supersedes the ADR 001 listing)

```ts
export const LOCATION_LAYERS = [
  'neighbourhood',
  'locality',
  'area_cluster',
  'sub_region',
  'city',
  'district',
  'state',
  'macro_region',
  'country',
] as const;

export type LocationLayer = (typeof LOCATION_LAYERS)[number];

export const OSM_ADMIN_LEVEL: Record<LocationLayer, number | null> = {
  neighbourhood: 11,
  locality: 10,
  area_cluster: 7,
  sub_region: null,
  city: 8,
  district: 6,
  state: 4,
  macro_region: null,
  country: 2,
};
```

Order is finest → coarsest, matching breadcrumb direction.

### Map-zoom contract

The picker and map view auto-snap to the layer whose polygon dominates the visible viewport:

| Zoom range | Default layer surfaced |
| ---------- | ---------------------- |
| 3 – 5      | Country / Macro Region |
| 5 – 7      | State                  |
| 7 – 9      | District               |
| 9 – 11     | City / Area Cluster    |
| 11 – 13    | Sub-Region / Locality  |
| 13 +       | Neighbourhood          |

Breadcrumb chrome: _"Showing: Bandra West · Locality"_ — the layer label updates as the user pans / zooms.

### Map-vendor vocabulary clash (documented, accepted)

Google Places' `locality` type means the **city** (Mumbai is a `locality` in Google's vocabulary), which is the opposite of SevaPremi's `locality` (Bandra West). Mapbox / OSM `admin_level=10` agrees with SevaPremi. The clash is real but contained:

- The bridge column (`osm_admin_level`) joins on the OSM convention, not Google's.
- Any code that pulls Google Places types maps them via a translation table — never assigns `place.type` directly to `localities.layer`.
- A short note ships in the geocoding-integration doc (when written): _"Our Locality ≠ Google Places' locality. Map via translation table; never copy directly."_

We accept the clash rather than rename our `locality` because _locality_ is the India-natural word — "aapki locality kya hai?" — and users matter more than a single API.

## Worked examples (all renames applied)

The three contexts from CLAUDE.md's pilot list, populated:

### Urban — Mumbai

```
Country         India
Macro Region    Western India
State           Maharashtra
District        Mumbai Suburban
City            Mumbai
Sub-Region      Western Suburbs            (Bandra–Andheri–Borivali)
Area Cluster    H-West Ward belt            (Bandra W + Khar W + Santacruz W)
Locality        Bandra West
Neighbourhood   Pali Hill
```

### Semi-urban — Dharamshala

```
Country         India
Macro Region    North India
State           Himachal Pradesh
District        Kangra
City            Dharamshala
Sub-Region      —  (town has no internal slicing at this scale)
Area Cluster    Upper Dharamshala           (McLeodganj + Bhagsu + Dharamkot + Naddi)
Locality        McLeodganj
Neighbourhood   Bhagsu Road
```

### Rural — Patdi (Gujarat)

```
Country         India
Macro Region    Western India
State           Gujarat
District        Surendranagar
City            —  (nearest: Surendranagar town, 60 km — not in this path)
Sub-Region      —
Area Cluster    Patdi Block                 (≈30 villages sharing PHC + APMC)
Locality        Patdi village
Neighbourhood   Patel vas                   (community lane)
```

Empty layers (`—`) are real-world gaps — the village has no City because the nearest one isn't part of its administrative path. The UI hides empty layers; it doesn't fabricate them.

## Mapping (supersedes ADR 001's tables)

### `stakeholders.jurisdiction_scope` (P2.9, 11 values → v2 layers)

| Current value       | v2 layer        | Notes                                                                                                                                    |
| ------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `household`         | `neighbourhood` | Single-household scope is rare; surface at Neighbourhood.                                                                                |
| `street`            | `neighbourhood` | 1:1.                                                                                                                                     |
| `locality`          | `locality`      | 1:1.                                                                                                                                     |
| `ward_or_panchayat` | `locality`      | A ward / panchayat IS the emotional locality.                                                                                            |
| `block`             | `area_cluster`  | 1:1.                                                                                                                                     |
| `city`              | `city`          | 1:1.                                                                                                                                     |
| `district`          | `district`      | 1:1.                                                                                                                                     |
| `state`             | `state`         | 1:1.                                                                                                                                     |
| `national`          | `country`       | Rename for clarity.                                                                                                                      |
| `multi_state`       | `macro_region`  | Multi-state IS the Macro Region scale.                                                                                                   |
| `international`     | (drop)          | Out of scope for the layer enum; cross-country stakeholders flagged via a separate `cross_border` column when the use case materialises. |

The follow-up migration that aligns `jurisdiction_scope` against this table is owed by the same P2.x slot that ADR 001 already promised — only the target values change.

### `localities.type` (P1 shipped, ad-hoc strings → v2 layers)

Unchanged from ADR 001 except for the renamed code ids:

| Current `type` | New `layer`                                       |
| -------------- | ------------------------------------------------- |
| `city`         | `locality` or `city` per row (per-pilot judgment) |
| `state`        | `state`                                           |
| `ward`         | `locality`                                        |
| `taluka`       | `area_cluster`                                    |

## Why these labels (and not the alternatives)

| Alternative considered      | Why rejected                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Keep "Nearby"**           | Not a noun, not a place, can't be drawn or linked. Every other layer is a thing.                                                                 |
| Layer 1 = "Block"           | Collides with the rural `area_cluster` mapping ("Patdi Block"). Two layers can't share a name.                                                   |
| Layer 1 = "Vicinity"        | Synonym for "Nearby" — same adjective problem.                                                                                                   |
| Layer 1 = "Mohalla"         | Hindi-specific. Doesn't translate cleanly across Tamil / Khasi / Marathi pilots.                                                                 |
| **Keep "Region"**           | Already overloaded in the ADR's own example table (NCR + Western Suburbs).                                                                       |
| Layer 4 = "Metro Slice"     | Reads strange in rural contexts where the layer is empty anyway.                                                                                 |
| Layer 4 = "Borough"         | British-English connotation; weak match for "Western Suburbs" / "South Mumbai".                                                                  |
| **Keep "Zone"**             | Postal / railway / police / RBI / sales / court / sales all use "zone" with different meanings.                                                  |
| Layer 8 = "Mega-Region"     | Reads tech-startup-y.                                                                                                                            |
| Layer 8 = "Belt"            | "Konkan belt", "cotton belt" — works for cultural/agricultural belts but reads strangely for "North-East India" or "Western India".              |
| Layer 8 = "Cultural Zone"   | Still uses "Zone"; doesn't solve the overload.                                                                                                   |
| **"Area Cluster" → "Belt"** | India-natural but linear/agricultural-flavoured; doesn't fit "Western Suburbs" or "Mumbai Harbour belt". Stay with the coined term + HelpAnchor. |

## Consequences

### Positive

- **No relative-to-user layer.** Every layer is a thing that can be drawn, named, linked, and shared.
- **Sub-Region and Macro Region telegraph scale.** "Sub-" + "Macro-" prefixes make the relationship to City and Country obvious. Users don't have to memorise an ordering.
- **One label per scale, no clashes.** "Zone" releases its overloaded duty; "Region" is no longer ambiguous.
- **Map tech bridge is explicit.** `osm_admin_level` is the canonical join key when integrating any map vendor. Geocoding code never has to guess.
- **HelpAnchor list shrinks.** ADR 001 needed anchors for `area-cluster`, `nearby`, `region`, `zone` (four novel terms). v2 needs `area-cluster`, `sub-region`, `macro-region` (three) — and two of those are prefix-explained.
- **Existing P2.11 pilots survive.** No URL changes; the layer column rename in P2.2 is the only schema impact.

### Negative

- **Three string renames across drafted plans.** P2.1, P2.2, P2.11.1 mention old labels. The plans are drafted-not-shipped (per CLAUDE.md hard rule 8 — "no backwards-compat shims for code that has not shipped"), so the rename is mechanical. Each plan gets a one-line "labels per ADR 004" note at its top during the next edit pass.
- **Help-articles seed needs three new articles** (`neighbourhood`, `sub-region`, `macro-region`) and one rename (`area-cluster`). One commit in P1.7's help-articles seed.
- **`localities.osm_admin_level` is a new column.** Trivial migration but it does push the P2.2 keystone migration by one column.

### Neutral

- **`packages/validators` exports change.** `LOCATION_LAYERS` array values change strings. No consumer ships yet, so no migration shim needed.
- **Macro Region polygons are computed unions, not stored shapes.** A Macro Region's geometry = `ST_Union(state_geom WHERE state IN belt_membership_table)`. Cheap at query time at this layer's scale.

## Implementation gating

| Phase | Work                                                                                                                                         | Status                                              |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| P2.2  | `localities.layer` enum uses v2 strings; add `osm_admin_level smallint NULL` column; validators export the v2 `LOCATION_LAYERS` const.       | Drafted; needs one-line label edit.                 |
| P1.7  | Help-articles seed: add `neighbourhood`, `sub-region`, `macro-region`; rename `nearby` slug to `neighbourhood` (if any drafts reference it). | Help-articles seed already exists; small append.    |
| P2.x  | `stakeholders.jurisdiction_scope` 11 → 9 migration using the table above.                                                                    | Already owed by ADR 001; only target values change. |
| P2.1  | Rewrite §3 against the v2 vocabulary.                                                                                                        | Drafted; needs edit.                                |

Each row lands as its own PR. No consumer ships until P2.2 (the keystone migration) — same gating ADR 001 established.

## References

- [ADR 001 — Location Layers](001-location-layers.md) — the 9-layer structure (preserved); this ADR amends only the labels and adds one column.
- [ADR 002 — Locality canonical paths](002-locality-canonical-paths.md) — path segments mirror the layer order; renames don't affect the path shape.
- [ADR 005 — Planning Regions](005-planning-regions.md) — NCR / MMR / BMR / CMA / KMA / HMDA overlays that don't fit the layer tree.
- [P2.2 locality model](../../.claude/plans/p2.2-locality-model.md) — keystone migration; absorbs the renames.
- OpenStreetMap admin_level convention: https://wiki.openstreetmap.org/wiki/Tag:boundary%3Dadministrative
- Google Places `types`: https://developers.google.com/maps/documentation/places/web-service/supported_types
