# ADR 016 — Location Hierarchy v2 (all-India, LGD-aligned)

> **Status:** Accepted · 03 Jul 2026
> **Decided by:** Ajay (founder)
> **Implements:** [.claude/plans/p4.1-location-hierarchy-v2.md](../../.claude/plans/p4.1-location-hierarchy-v2.md)
> **Touches:** `localities` (v2 cluster 3), `packages/validators`, `packages/db/src/schema/posts.ts`
> **Freeze waiver:** yes — CHECK widening + additive columns on `localities` during the v2 freeze (to
> 2027-05). Zero new tables, zero drops, zero renames, no FK/ID changes.

## Context

The founder drafted a ChatGPT location-hierarchy redesign (all-India, LGD-aligned, single
self-referencing table, materialized path, type taxonomy). Auditing it against the live schema
found SevaPremi already has ~80% of it built: `localities` already has `parent_id`, `path text[]`,
`lgd_code`, PostGIS `center`/`boundary`, `aliases`, `pincodes`, `metadata`, RLS, and 16 FK
references across the app. The proposal assumed a greenfield Prisma project; adopting it wholesale
(new `Location` table, new `LocationType` lookup table, renamed columns) would break everything
for no benefit.

The audit also found real gaps:

- **F4** — `localities_layer_check` only allows 9 values; 4 of the founder's needed levels
  (`union_territory`, `subdistrict`, `block`, `municipal_corporation`, …) don't fit.
- **F5 (bug)** — `packages/db/src/schema/posts.ts` still declares the **v1** `localities` shape
  (`type`, `lat`, `lng`), not the live v2 columns (`layer`, `path`, `lgd_code`, PostGIS geography).
  Any Drizzle-typed code touching localities is lying about the real schema.
- **F6** — two divergent TS layer enums: `packages/validators/src/locality-hub.ts` (ADR-001 UX
  set: `nearby, region, zone`…) vs `packages/validators/src/v2/c3-location.ts` (matches the DB
  CHECK). No single source of truth.
- **F7** — no trigger maintains `path`; P3.11 backfilled it by hand. No GIN index on `path`, so
  descendant queries (`path @> array[slug]`) would seq-scan as data grows.
- **F8** — current data is tiny (India + ~9 states + ~9 districts + ~12 pilot leaves). This is the
  cheapest point to widen the taxonomy, before the P4.2 directory multiplies rows.

## Decision

### D1 — Keep `localities`; reject the new `Location` table and the `LocationType` lookup table

Renaming or duplicating the table buys nothing and breaks 16 FK references. A `LocationType`
lookup table adds a join to every location query, a new RLS surface, and FK churn on a frozen
schema for data that's a stable government taxonomy, not editorial content. Instead: a widened
`layer` CHECK + one canonical `LOCATION_TYPES` TS map (value → class/rank/label/legacy) is
type-safe end-to-end and cheaper. Net result: **zero new tables** — better than the source
proposal's two-table target.

### D2 — Widen `layer` CHECK to 23 values in 4 classes

```ts
export const LOCATION_TYPES = {
  // class: administrative (LGD spine)
  country: { class: 'administrative', rank: 0, label: 'Country' },
  macro_region: { class: 'administrative', rank: 5, label: 'Zone', legacy: true },
  state: { class: 'administrative', rank: 10, label: 'State' },
  union_territory: { class: 'administrative', rank: 10, label: 'Union Territory' },
  division: { class: 'administrative', rank: 15, label: 'Division' },
  sub_region: { class: 'administrative', rank: 15, label: 'Sub-region', legacy: true },
  district: { class: 'administrative', rank: 20, label: 'District' },
  subdistrict: { class: 'administrative', rank: 25, label: 'Taluka / Tehsil' },
  block: { class: 'administrative', rank: 27, label: 'Block' },
  // class: local_body (governance)
  municipal_corporation: { class: 'local_body', rank: 30, label: 'Municipal Corporation' },
  municipality: { class: 'local_body', rank: 31, label: 'Municipality' },
  nagar_panchayat: { class: 'local_body', rank: 32, label: 'Nagar Panchayat' },
  gram_panchayat: { class: 'local_body', rank: 33, label: 'Gram Panchayat' },
  // class: settlement (where people say they live)
  metro_city: { class: 'settlement', rank: 40, label: 'Metro City' },
  city: { class: 'settlement', rank: 41, label: 'City' },
  town: { class: 'settlement', rank: 42, label: 'Town' },
  village: { class: 'settlement', rank: 43, label: 'Village' },
  // class: subdivision (inside a settlement)
  suburb: { class: 'subdivision', rank: 50, label: 'Suburb' },
  area_cluster: { class: 'subdivision', rank: 50, label: 'Area cluster', legacy: true },
  ward: { class: 'subdivision', rank: 51, label: 'Ward' },
  locality: { class: 'subdivision', rank: 52, label: 'Locality' },
  neighbourhood: { class: 'subdivision', rank: 53, label: 'Neighbourhood', legacy: true },
  hamlet: { class: 'subdivision', rank: 54, label: 'Hamlet' },
} as const;
```

Simplifications vs the source proposal: Taluka/Tehsil/Block collapse to `subdistrict` + `block`
only (LGD itself distinguishes only Sub-District from Block; per-state naming goes in
`metadata.local_term` if ever needed). Legacy values (`macro_region`, `sub_region`,
`area_cluster`, `neighbourhood`) stay valid and keep working — `legacy: true` just hides them from
new-entry pickers; no forced data rewrite. `rank` is advisory (sorting, breadcrumb order, ±1
adjacency) and **not** DB-enforced — Indian geography has too many exceptions (a village parents
to a Gram Panchayat; a metro city parents to a taluka) for a rigid parent-rank rule. Classes live
only in TS, not as a column.

### D3 — New columns: `census_code`, `is_active`; keep `layer`/`path` names and semantics

- `census_code text`, unique where not null — pairs with the existing (unused) `lgd_code` for bulk
  LGD/Census imports later.
- `is_active boolean not null default true` — merged/renamed places deactivate;
  `locality_disambiguations` (already live) handles the redirect.
- Column stays named `layer` (not `location_type`) — renaming touches 50+ call sites for
  cosmetics only. `path` semantics stay exactly as backfilled: root-first slug array including
  self.
- Rejected: `latitude`/`longitude` columns (PostGIS `center geography` is strictly better and
  already powers near→far KNN), `official_name` (covered by `name` + `name_local` + `aliases[]` +
  live `localities_i18n`), a `level` column (depth = `array_length(path, 1)`; display rank lives
  in the TS map — two sources of truth is how columns rot).

### D4 — Path becomes trigger-maintained, not hand-backfilled

`localities_build_path()` (BEFORE INSERT OR UPDATE OF `parent_id`, `slug`) rebuilds `path` as
`parent.path || own slug` (root: `array[slug]`). A subtree re-path pass (statement-level, rare,
editorial-only) handles reparent/rename. A one-time recursive-CTE backfill sweep is a safety net
in case any row disagrees with its parent chain — should be a no-op after P3.11's manual work.
This permanently fixes the P3.11 gotcha (no trigger existed; path was hand-maintained).

### D5 — GIN index on `path`

`localities_path_gin_idx` — makes every descendant query (`path @> array[slug]`, the primitive
every hub/directory/facet query composes from) index-backed instead of a seq-scan as data grows
past the pilot's ~30 rows.

### D6 — Fix Drizzle drift (F5) and consolidate the TS layer enum (F6)

`packages/db/src/schema/posts.ts` `localities` def is replaced with the real v2 column set. New
`packages/validators/src/location-types.ts` becomes the single source of truth (`LOCATION_TYPES`
map + `locationType` Zod enum, snapshot-tested); `v2/c3-location.ts`'s `LocalityLayerEnum`
re-exports from it. `locality-hub.ts`'s `LOCALITY_LAYERS` (the divergent ADR-001 UX set) is left
alone this session — deprecating/migrating its call sites is UI-wiring work, scoped to PR 2.

## Founder decisions (03 Jul 2026)

1. First full-depth pilots = **both** Kangra/Dharamshala (rural) and one metro (Mumbai/Borivali
   default, BLR swap possible) — exercises both taxonomy halves immediately. Seeded in Session A2.
2. **Divisions: skip seeding.** `division` stays in the taxonomy; no rows seeded until a state
   needs one — no schema change required later.
3. **Reclassify the ~12 legacy pilot rows now**, in Session A2, as idempotent editorial data-fix
   statements (not a migration) — clean facets at directory launch.
4. **Taluka/Tehsil collapse into `subdistrict` confirmed** (label "Taluka / Tehsil",
   `metadata.local_term` for state naming); `block` stays a separate type.

## Consequences

**Positive** — Additive only: no row is dropped, no ID changes, no FK moves. Existing RLS (public
read / editorial write / no delete) already matches what the directory needs — no RLS changes.
Every existing `layer` value stays valid. Fixes two real bugs (Drizzle drift, missing path
trigger/index) as part of the same migration. Beats the source proposal's target of "only two
tables" by shipping zero new tables.

**Negative / risks**

- Snapshot tests will fail loudly (`locality-content.test.ts`'s "9 ADR-001 layers" assertion,
  `LOCALITY_LAYERS` length checks) — intended; they're the checklist of call sites still to
  migrate in PR 2 (`AddLocalityDialog`, common-catalogue ±1 adjacency, locality hub header,
  missions `scope_layer` filter).
- Single-primary-parent tree doesn't model multi-parent reality (a suburb spanning wards, Mumbai
  spanning talukas). `locality_relations` (`also_in`/`services`) is already designed in the frozen
  v2 schema for this — ship it only when a real case arrives (no new ADR needed, already in the
  frozen design).
- Local-body vs settlement duality (Mumbai the metro city vs MCGM the municipal corporation) is
  deliberately not modelled as two nodes by default — record the local body in
  `metadata.local_body` unless governance features need a real sibling node.

## Open items

1. Bulk LGD/Census import script keyed on `lgd_code`/`census_code`, once pilot geographies are
   chosen beyond the two Session A2 seed chains.
2. PR 2 (UI wiring): `AddLocalityDialog` class-grouped picker, `LOCATION_TYPES`-driven labels,
   catalogue rank-based adjacency, missions `scope_layer` filter, `locality-content.test.ts`
   rewrite, hub header label.
3. Admin "verify tree integrity" job (recursive-CTE check, same technique as the backfill sweep)
   — not built this session; the sweep alone is the safety net for now.
