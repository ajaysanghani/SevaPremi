# Plan — Map + current location + navbar location pill

Phase 1 work, P1/locations. Replaces the stub `LocationPicker` with a real
map, real geolocation, and a reverse-geocoded label in the navbar.

## Scope (this PR)

Client-only map + geocoding. No DB, no `localities` table, no snap-to-
known-locality. Those land in their own PR (one-table-per-PR rule).

1. Add `maplibre-gl` to `apps/web`.
2. New server route `POST /api/geocode/reverse` — proxies Nominatim with
   a proper `User-Agent: SevaPremi/0.1 (ajay@10xgrowth.com)` header and
   an in-memory LRU cache. Enforces ≤1 req/sec across all callers.
3. New client component `<LocationMap />` — isolated MapLibre wrapper,
   dynamically imported so SSR stays clean. Uses OpenFreeMap tiles via
   `NEXT_PUBLIC_MAP_TILES_URL`.
4. Rewrite `<LocationPicker />`:
   - Dropdown list (existing pilot localities, kept as-is).
   - "📍 Use my location" → browser Geolocation API → `/api/geocode/
reverse` → set label.
   - "Select on map…" → modal with `<LocationMap />`; click map places
     marker and reverse-geocodes.
5. Persist selection in an httpOnly-safe cookie `sp_loc`
   (`{label, lat, lng, kind, raw}` — 1 year). Read from RSCs via a
   `getLocation()` helper.

## Out of scope (next PRs)

- `localities` table, RLS, LGD/Census village ingestion.
- Snapping to SevaPremi-known GP / ward so problems route correctly.
- i18n of place names (Nominatim returns English; OK for Phase 1).
- Mobile map UX polish, bottom-sheet picker.
- Search/autocomplete box inside the map modal.

## Env config

No API keys. Added to `.env.example`:

```
NEXT_PUBLIC_MAP_TILES_URL=https://tiles.openfreemap.org/styles/liberty
NEXT_PUBLIC_MAP_ATTRIBUTION=© OpenStreetMap contributors · Tiles by OpenFreeMap
NOMINATIM_URL=https://nominatim.openstreetmap.org
NOMINATIM_CONTACT_EMAIL=ajay@10xgrowth.com
```

## Display rules

Navbar pill shows the **most specific civic unit** Nominatim returns, in
this priority:

1. `address.suburb` / `address.neighbourhood` (urban ward-ish)
2. `address.village` / `address.hamlet`
3. `address.town` / `address.city`
4. `address.county` / `address.state_district`
5. Fallback: `display_name.split(',')[0]`

Dropdown header (expanded) shows a breadcrumb:
`{locality} · {city|district} · {state} · {postcode}`.

## Rate-limit & usage-policy compliance

Nominatim OSM Foundation policy: max 1 req/sec, UA + contact email,
cache results, no heavy bulk. Implemented with:

- In-memory LRU (max 500 entries, 24h TTL) keyed on `lat,lng` rounded
  to 4 decimals (~11 m).
- Token-bucket rate limiter (1 req / 1000 ms) in the route handler.
- Migration path: swap `NOMINATIM_URL` to a self-hosted Nominatim when
  we exceed ~5k/day.

## Files touched

```
apps/web/package.json                          # + maplibre-gl
apps/web/components/location-picker.tsx        # rewrite
apps/web/components/location-map.tsx           # NEW
apps/web/app/api/geocode/reverse/route.ts      # NEW
apps/web/lib/location-cookie.ts                # NEW
.env.example                                   # + map vars
```

## Follow-ups queued

- PR: `localities` table + RLS + LGD ingest (authoritative locality
  resolver).
- PR: snap reverse-geocode to `localities.id`; persist `locality_id`
  instead of raw Nominatim name.
- PR: swap OpenFreeMap → self-hosted Protomaps PMTiles on
  Cloudflare R2 when traffic warrants.
