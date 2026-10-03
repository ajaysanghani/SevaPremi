# Geo & Localities

## Purpose

Canonical 9-layer geography that every entity (problem, mission, circle, event, organization, story) anchors to. One table, one canonical URL per locality, one resolver that maps GPS → locality_id.

## Owns

- `localities` (path, canonical_url_path, parent_id, layer, osm_admin_level, aliases[], pincodes[])
- `locality_disambiguations` (slug → canonical_url_path, for legacy URL redirects)
- `planning_regions` + `locality_planning_regions` (sidecar overlay for NCR, MMR, etc.)
- `resolve_locality(...)` SQL function (already shipped)

## Tables (v2 cluster 3)

See [db-v2/tables.md](../db-v2/tables.md). 7 create-now tables.

## Layer model

Per [ADR 001](../adr/001-location-layers.md) + [ADR 004](../adr/004-location-layers-v2-renames.md):

Neighbourhood → Locality → Area Cluster → Sub-Region → City → District → State → Macro Region → Country

`osm_admin_level` is the canonical bridge to OpenStreetMap / Mapbox / Google Places.

## Contract

- Every public-facing entity has a `locality_id FK`. Use the deepest known layer.
- URLs are canonical: `/localities/<state>/<district>/<leaf>`. Bare slugs redirect or render a disambiguation page (per [ADR 002](../adr/002-locality-canonical-paths.md)).
- Planning regions (NCR, MMR, BMRDA, CMDA, KMDA, HMDA) live in a **sidecar overlay**, not the layer tree (per [ADR 005](../adr/005-planning-regions.md)).
- GPS resolver: client sends `(lat, lng)`, server returns the deepest matching locality + ancestor chain.

## Used by

- [community/problems-solutions-stories.md](../community/problems-solutions-stories.md)
- [community/seva-missions.md](../community/seva-missions.md)
- [community/seva-groups.md](../community/seva-groups.md)
- [units/sevamilan.md](../units/sevamilan.md), [units/sevayatra.md](../units/sevayatra.md), [units/sevakendra.md](../units/sevakendra.md)
- [foundations/search.md](./search.md) for radius-defaulted queries

## Open questions

- Map tile provider (default MapTiler; revisit if costs > ₹5k/mo) — see [pending-decisions.md](../pending-decisions.md)
