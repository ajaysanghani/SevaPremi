# ADR 001 — Location Layers

> **Status:** Accepted · 07 May 2026 · **Amended by [ADR 004](004-location-layers-v2-renames.md) on 11 May 2026** (three label renames + `osm_admin_level` column). The 9-layer _structure_ on this page is the canonical reference; the _labels_ below (Nearby / Region / Zone) are superseded by ADR 004's (Neighbourhood / Sub-Region / Macro Region). Use ADR 004's tables when implementing.
> **Decided by:** Ajay (founder)
> **Supersedes:**
>
> - The 6-bucket geographic-scope collapse in [P2.1 §3](../../.claude/plans/p2.1-left-panel-ia-overhaul.md#3-geographic-hierarchy-table) (drafted, not shipped).
> - The 14-value `localities.kind` enum draft in [P2.2 §A2](../../.claude/plans/p2.2-locality-model.md) (drafted, not shipped).
>   **Companion (overlay layer):** [ADR 005 — Planning Regions](005-planning-regions.md) for NCR / MMR / metro authority overlays that do not fit the layer tree.

## Context

SevaPremi has accumulated three overlapping vocabularies for "where is this?":

1. The shipped `localities.type` column (P1) accepting ad-hoc strings: `city`, `state`, `ward`, `taluka`.
2. The shipped `stakeholders.jurisdiction_scope` enum (P2.9): `household`, `street`, `locality`, `ward_or_panchayat`, `block`, `city`, `district`, `state`, `national`, `multi_state`, `international` (11 values).
3. The drafted P2.1 left-panel scope buckets: `Nearby`, `My Locality`, `Cluster`, `City`, `Region`, `National` (6 values).
4. The drafted P2.2 `localities.kind` enum: `country | state | union_territory | district | block | taluka | tehsil | … | ward | zone | sector | colony` (~14 values, kitchen-sink admin).

These models answer different questions but were never reconciled. The result is drift between the storage taxonomy, the user-facing picker, and the engines that read both.

## Decision

**Adopt a single 9-layer "Location Layers" vocabulary as the human-experience axis.** It is the unit at which content is surfaced, CTAs are gated, and rollups are computed. It is universal across rural / semi-urban / metro pilots — every layer has a clear _purpose_ that holds in all three contexts.

| #   | Layer            | Purpose                 | Universal meaning                      | Metro              | Village            | Semi-urban                  |
| --- | ---------------- | ----------------------- | -------------------------------------- | ------------------ | ------------------ | --------------------------- |
| 1   | **Nearby**       | Action                  | Immediate walkable surroundings        | Your street        | Homes around chowk | Nearby shops + homes        |
| 2   | **Locality**     | Identity                | Place people emotionally identify with | Bandra West        | Village name       | Small-town sector           |
| 3   | **Area Cluster** | Collaboration           | Nearby connected communities           | Western Suburbs    | 5 nearby villages  | Industrial-residential belt |
| 4   | **Region**       | Coordination            | Shared ecosystem / governance area     | NCR / South Mumbai | Tehsil belt        | Development corridor        |
| 5   | **City**         | Urban / economic anchor | Main service & commerce centre         | Mumbai             | Nearest town       | Municipal town              |
| 6   | **District**     | Administration          | Official district authority            | Pune District      | Kutch District     | (same)                      |
| 7   | **State**        | Policy & culture        | State identity / governance            | Maharashtra        | Gujarat            | Punjab                      |
| 8   | **Zone**         | Macro geography         | Large civilizational / geographic belt | Western India      | North-East India   | Central India               |
| 9   | **Country**      | National context        | Nation                                 | India              | India              | India                       |

Three vocabulary nuances locked in by this decision:

- **Cluster → Area Cluster.** "Cluster" is overloaded across product domains; "Area Cluster" makes the spatial meaning explicit. Code-level identifier: `area_cluster`. Display label: `Area Cluster`.
- **National → Country.** Concrete and future-extensible (one day SevaPremi runs in another country; the layer name doesn't have to mutate).
- **District / State / Zone re-emerge as first-class layers.** P2.1 treated them as picker filters only; the universal-purpose argument promotes them back to first-class. They carry distinct purposes (Administration / Policy / Macro), not duplicates of Region.

### Naming the system noun

The system noun is **Location Layers** (Title Case, two words). Used in:

- `<HelpAnchor slug="location-layers">` — copy explains the universal model.
- Storage column: `localities.layer` (text, one of the 9 values below) — the shipped `type` column gets renamed in the P2.2 migration.
- API filter: `?layer=area_cluster`, etc.
- Picker UI label: "Showing: Auroville · Locality" (layer in user's locale).

### Code-level enum (canonical)

```ts
export const LOCATION_LAYERS = [
  'nearby',
  'locality',
  'area_cluster',
  'region',
  'city',
  'district',
  'state',
  'zone',
  'country',
] as const;
export type LocationLayer = (typeof LOCATION_LAYERS)[number];
```

Order is from finest (Nearby) to coarsest (Country). A locality may sit on more than one layer in different contexts (a panchayat is a Locality for residents and an Area Cluster for the surrounding hamlets) — this is handled by the P2.2 DAG sidecar (`locality_relations`), not by per-row layer choices.

## Mapping to existing enums

### `stakeholders.jurisdiction_scope` (shipped P2.9, 11 values)

| Current value       | Maps to layer  | Notes                                                                                                                                                                  |
| ------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `household`         | `nearby`       | Single-household scope is rare; treat as Nearby for surfacing.                                                                                                         |
| `street`            | `nearby`       | Same — Nearby is the universal Action layer.                                                                                                                           |
| `locality`          | `locality`     | 1:1.                                                                                                                                                                   |
| `ward_or_panchayat` | `locality`     | A ward/panchayat IS the user's emotional locality; collapse to Locality.                                                                                               |
| `block`             | `area_cluster` | Blocks group panchayats — exactly the Area Cluster definition.                                                                                                         |
| `city`              | `city`         | 1:1.                                                                                                                                                                   |
| `district`          | `district`     | 1:1.                                                                                                                                                                   |
| `state`             | `state`        | 1:1.                                                                                                                                                                   |
| `national`          | `country`      | "National" is the project-wide synonym; rename to `country` for clarity.                                                                                               |
| `multi_state`       | `zone`         | Multi-state IS the Zone macro layer (Western India = MH + GJ + RJ + GA, etc.).                                                                                         |
| `international`     | (drop)         | Out of scope for the Location Layers vocabulary; cross-country stakeholders flagged differently (a separate `cross_border boolean` column when the use case shows up). |

The migration to align `stakeholders.jurisdiction_scope` is **not part of this ADR**. It will land as a follow-up phase once P2.2 is shipped (so the layer enum has a single home in `packages/validators`). Until then, the 11-value enum stays — any new stakeholder import uses values that already match the mapping above.

### `localities.type` (shipped P1, ad-hoc strings)

The 12 P1 pilot localities were seeded with `type` values: `city`, `state`, `ward`, `taluka`. Migration in P2.2 will rename `type` → `layer` and remap:

| Current `type` | New `layer`                       | P1 rows affected                                                                                                                                                                                       |
| -------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `city`         | `locality` or `city` per locality | Auroville, Tiruvannamalai, Dharamshala, Bir, Guwahati, Jaipur are _Localities_ (people identify with them). Bengaluru/Pune/Mumbai-Wards stay as Locality children of an explicit City row to be added. |
| `state`        | `state`                           | Meghalaya, Nagaland.                                                                                                                                                                                   |
| `ward`         | `locality`                        | Bengaluru Ward, Pune Ward, Mumbai Ward.                                                                                                                                                                |
| `taluka`       | `area_cluster`                    | Patdi Block.                                                                                                                                                                                           |

### P2.1 left-panel scope buckets (drafted, 6 values)

P2.1's collapse to `Nearby / My Locality / Cluster / City / Region / National` is **superseded by this ADR**. The picker exposes all 9 layers as filter chips; the panel chrome (`Showing: Auroville · Locality`) shows the active layer name. The CTA-Engine constraints from P2.1 §3 (citizens act-bounded above City) carry over unchanged — they map cleanly to the 9-layer set.

P2.1's "Action Circle vs Mission Action Circle" naming distinction (Cluster/City scope = Action Circle, Region+ = Mission Action Circle) is preserved and extended:

- Layers 1–5 (Nearby → City) → **Action Circle**.
- Layers 6–9 (District → Country) → **Mission Action Circle**.

### P2.2 `localities.kind` (drafted, 14 values)

Drop the `kind` column from P2.2's draft schema. Replace with `layer` (one of the 9). Administrative sub-types (e.g. `municipal_corporation`, `union_territory`) move into a `localities.metadata` JSONB sidecar where they belong — they're admin shape, not human-experience layer.

## Consequences

### Positive

- **One vocabulary across product surfaces.** Picker, CTAs, stakeholder routing, Matching Engine, and Trust Engine all read the same enum.
- **Universal — no metro-vs-village split.** Each layer has a defensible meaning in all three pilot contexts.
- **Future-extensible.** Adding `Country` (vs hard-coding India) means an EU pilot doesn't need a vocabulary change.
- **HelpAnchor coverage.** A single `/help/location-layers` article explains the system to users; novel layer names (`Area Cluster`, `Zone`) get individual anchors.
- **Investor narrative.** "We worked out a 9-layer human-centric geography that maps to every kind of place in India" is a defensible answer to "how do you handle rural / semi-urban / metro at the same time?"

### Negative

- **Reverses P2.1's collapse.** Authors of P2.1 will need to rewrite §3 against this ADR. Mitigation: P2.1 is drafted-not-shipped; one editor pass.
- **Migration owed on `stakeholders.jurisdiction_scope`.** 11 values → 9 layers; ~36 Live rows + 43 Test rows already tagged with the old vocabulary. Must rewrite + rename column in a follow-up migration. **Tracked as the next P2.x slot.**
- **Migration owed on `localities.type` → `layer`.** Touches all P1-shipped pilots + every FK to `posts.locality_id` etc. Mitigation: P2.2 is doing this rewrite anyway; ADR sharpens the target.

### Neutral

- **Layer ordering ambiguity.** Region (NCR) crosses District boundaries; City (Mumbai) is one specific District but a Region (MMR) wraps City + adjacent districts. The DAG sidecar `locality_relations` (`also_in`, `services`, `informally_part_of`) handles these overlaps; the layer enum itself doesn't need to express them.

## Implementation gating

This ADR is the **vocabulary spec**. It does not ship code. The implementation work that follows it:

| Phase | Work                                                                                                                                                            | Status                                         |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| P2.1  | Update §3 to use the 9 layers; pull persona × layer CTA matrix.                                                                                                 | Drafted; needs edit.                           |
| P2.2  | `localities.layer` column (replacing `type` / `kind`); validators export `LOCATION_LAYERS`; PostGIS RPCs walk parent_id by layer.                               | Drafted; needs edit.                           |
| P2.x  | Migrate `stakeholders.jurisdiction_scope` (11 → 9 values via mapping table above). Update P2.9 sidecar CSVs. Re-seed if any row's mapping is non-deterministic. | Not yet drafted.                               |
| P1.7  | Add `<HelpAnchor slug="location-layers">` + 9 per-layer help articles to the seed.                                                                              | Help-articles seed already exists; one append. |
| P2.x  | `<LocationLayerChip>` component in `packages/ui` rendering the active layer next to the locality name in the global picker.                                     | Not yet drafted.                               |

Each row above lands as its own PR. None of the consumers can ship until the column rename in P2.2 lands; P2.2 is the keystone.

## References

- **[ADR 004 — Location Layers v2: renames + map-tech alignment](004-location-layers-v2-renames.md)** — amends this ADR's labels (Nearby → Neighbourhood; Region → Sub-Region; Zone → Macro Region) and adds the `osm_admin_level` column. Locks Sub-Region semantic to "sub-city only" so the Region-vs-City contradiction in this ADR's example table is resolved.
- **[ADR 005 — Planning Regions](005-planning-regions.md)** — NCR / MMR / BMRDA / CMDA / KMDA / HMDA overlays. Sidecar to the 9 layers, not a 10th layer. Solves the "where does NCR sit?" question this ADR could not answer.
- Founder's universal-applicability table (07 May 2026 chat) — copied verbatim into Decision section.
- [P2.1 left-panel IA](../.claude/plans/p2.1-left-panel-ia-overhaul.md) §3 — superseded.
- [P2.2 locality model](../.claude/plans/p2.2-locality-model.md) §A2 — superseded.
- [P2.9 stakeholders cleanliness seed](../.claude/plans/p2.9-stakeholders-cleanliness-seed.md) — `jurisdiction_scope` introduced; will need follow-up migration to align.
- [docs/architecture.md](../architecture.md) — Intent / Trust / Action layers (orthogonal to Location Layers; both axes coexist).
