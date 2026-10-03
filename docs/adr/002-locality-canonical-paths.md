# ADR 002 — Locality canonical paths & slug disambiguation

> **Status:** Accepted · 08 May 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 001 — Location Layers](001-location-layers.md)
> **Supersedes:**
>
> - The single-segment `/[locale]/localities/<slug>` route shipped in [P2.11](../../.claude/plans/p2.11-locality-hub.md). The 11 pilot URLs from that PR remain valid via redirect; the canonical shape becomes hierarchical.
> - The implicit assumption in [P2.2 §A2](../../.claude/plans/p2.2-locality-model.md) that `localities.slug` is globally unique. It is not, and cannot be, at scale.

## Context

P2.11 shipped per-locality hub pages at `/[locale]/localities/<slug>` for 11 priority pilot localities. That works only because every name in the curated set happens to be unambiguous within India today. At any reasonable scale, place names in India are **not** unique:

| Name                           | Real conflicts in India                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| **Aurangabad**                 | Maharashtra (city, ~1.2M) · Bihar (city, ~270k) · UP (multiple villages)                              |
| **Hyderabad**                  | Telangana (metro, ~10M) · Tamil Nadu (small town)                                                     |
| **Bir**                        | Himachal Pradesh / Kangra (paragliding hub) · Madhya Pradesh / Chhindwara · Bihar (multiple villages) |
| **Rampur**                     | ~80+ villages across UP / Bihar / Punjab / Haryana                                                    |
| **Belgaum** vs **Belagavi**    | Renamed (2014); both names must resolve                                                               |
| **Bombay** vs **Mumbai**       | Renamed (1995); both names must resolve                                                               |
| **Madhipura** vs **Madhepura** | Bihar; near-identical spelling, different districts                                                   |

A SevaPremi index that needs to address ~6.6 lakh villages, ~7800 census/statutory towns, ~770 districts, and ~775 cities cannot key URLs off a single-segment kebab-case slug. We need a deterministic disambiguation strategy now — before we seed beyond the pilot set, before we publish a sitemap with conflicting canonicals, and before any third party (a Saathi flyer, a partner NGO, an investor deck) hands out URLs that would later break.

## Decision

**Adopt hierarchical path-based canonical URLs, with bare-slug routes acting as a thin redirect / disambiguation layer.**

### Canonical URL shape

One URL per place. Path segments mirror ADR 001 layers walking from coarsest to finest:

```
/[locale]/localities/<state>                           # state hub
/[locale]/localities/<state>/<district>                # district hub
/[locale]/localities/<state>/<district>/<leaf>         # village, town, area cluster, ward
/[locale]/localities/<state>/<district>/<city>/<ward>  # urban ward (one extra level)
```

Concrete:

- `/localities/maharashtra/aurangabad` — Aurangabad city, Maharashtra
- `/localities/bihar/aurangabad` — Aurangabad city, Bihar
- `/localities/himachal-pradesh/kangra/bir` — Bir, HP
- `/localities/madhya-pradesh/chhindwara/bir` — Bir, MP
- `/localities/karnataka/bengaluru-urban/koramangala` — Koramangala ward
- `/localities/tamil-nadu/viluppuram/auroville` — Auroville (primary parent; the TN+Puducherry cross-jurisdiction handled via P2.2 `locality_relations` `also_in` row)

Locale prefix follows next-intl routing (default locale omits the prefix; Hindi prefixes with `/hi`).

### Bare-slug route behaviour

`/[locale]/localities/<slug>` (single segment) does **not** disappear. It acts as a thin lookup against `locality_disambiguations`:

| Lookup result                            | Behaviour                                                                                                                                                                                                              |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exactly one canonical match              | `301` redirect to the deep path.                                                                                                                                                                                       |
| Multiple canonical matches               | Render a disambiguation page (server component, `noindex, follow`) listing every candidate with parent breadcrumb labels — e.g. "Bir, Kangra district, Himachal Pradesh" / "Bir, Chhindwara district, Madhya Pradesh". |
| No match                                 | `notFound()` → existing `not-found.tsx`.                                                                                                                                                                               |
| Renamed-name alias (`belgaum`, `bombay`) | `301` to current canonical (`/localities/karnataka/belagavi/...`, `/localities/maharashtra/mumbai-suburban/...`).                                                                                                      |

The 11 P2.11 pilot URLs (`/localities/dharamshala`, `/localities/auroville`, etc.) become entries in `locality_disambiguations` with `resolution='redirect'` to their canonical deep paths. **No published URL breaks.**

### Schema additions (P2.2 territory)

These columns are owed by the P2.2 migration; capturing them here so the design is locked before code lands.

#### Add to `localities`

| Column               | Type     | Purpose                                                                                                                                                                                                                                                                               |
| -------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `path`               | `text[]` | Materialised ancestor chain — `["maharashtra","aurangabad-district","aurangabad"]`. Built via trigger from a `parent_id` walk on insert/update.                                                                                                                                       |
| `canonical_url_path` | `text`   | Slash-joined `path` cached for fast lookup. Example: `maharashtra/aurangabad-district/aurangabad`. **`UNIQUE` index** — this is the load-bearing uniqueness invariant.                                                                                                                |
| `lgd_code`           | `text`   | Local Government Directory code from [lgdirectory.gov.in](https://lgdirectory.gov.in/). Deterministic disambiguation tie-breaker — every village / panchayat / district / state has one. Stored, **not** in the URL. `UNIQUE` index, nullable for entries that don't have a code yet. |
| `aliases`            | `text[]` | Historical / alternate names. `["belgaum"]` on the Belagavi row. Used for redirect lookup; the slug is not in here. Default `[]`.                                                                                                                                                     |
| `pincodes`           | `text[]` | Pincode strings covering this locality. Used for verification matching ("user reported pincode 176077 → match Bir HP, not Bir MP"), **not** for URL construction.                                                                                                                     |

#### New table

```sql
locality_disambiguations(
  short_slug    text PRIMARY KEY,           -- "bir", "aurangabad", "dharamshala"
  resolution    text NOT NULL
                CHECK (resolution IN ('redirect','disambiguate')),
  canonical_path text,                       -- non-null when resolution='redirect'
  candidates_jsonb jsonb,                    -- non-null when resolution='disambiguate'
                                             -- shape: [{path, label, parents[]}, ...]
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (resolution = 'redirect' AND canonical_path IS NOT NULL) OR
    (resolution = 'disambiguate' AND candidates_jsonb IS NOT NULL)
  )
);
```

The table is regenerated from `localities` by a `pg_cron` job nightly (and on every locality-seed run): for each distinct leaf-segment slug, count matching localities; one match → `redirect`, multiple → `disambiguate`. RLS: read-public, write-editorial-only.

#### Change to `localities.slug`

`localities.slug` keeps its existing `UNIQUE` constraint **per parent** — drop the global `UNIQUE`, replace with `UNIQUE (parent_id, slug)` so two `bir` rows can co-exist as long as their parents differ. The global URL uniqueness lives on `canonical_url_path`.

## Why not the alternatives

| Pattern                          | Example                          | Why rejected                                                                                                                                                             |
| -------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Numeric suffix                   | `aurangabad`, `aurangabad-2`     | Brittle (depends on insert order). Bad SEO — search engines see two competing canonicals. The "winner" can flip if the first row is deleted. No human signal in the URL. |
| State-code suffix only           | `aurangabad-mh`, `aurangabad-br` | Doesn't disambiguate same-state duplicates (Rampur exists in 80+ UP villages). Ugly.                                                                                     |
| Pincode suffix                   | `bir-176077`                     | Pincodes span multiple villages and change over time; the URL becomes a poor representation of the place.                                                                |
| LGD code in URL                  | `bir-lgd-243891`                 | Stable but opaque. Terrible for SEO and humans. Worth carrying as a column for tie-breaking, but not in URLs.                                                            |
| Random short hash                | `bir-x7q2`                       | Stable but opaque. Same problem as LGD code, with less institutional backing.                                                                                            |
| Drop slugs entirely (UUIDs only) | `/localities/d4f3...`            | Maximum stability, zero SEO. Unacceptable.                                                                                                                               |

The path-based hierarchy wins because:

1. **It matches the mental model** — anyone explaining "Bir" already says "Bir, near Dharamshala in Himachal" or "the Bir in Madhya Pradesh".
2. **It scales to 6.6 lakh villages** without colliding.
3. **It is SEO-canonical** — Google reads the path as breadcrumb signal automatically (and we emit `BreadcrumbList` JSON-LD for it).
4. **It maps 1:1 to ADR 001 layers** — each path segment IS a layer.
5. **It composes** — district hubs (`/localities/maharashtra/aurangabad-district`) and state hubs (`/localities/maharashtra`) emerge for free as prefixes of the same tree.

## Consequences

### Positive

- **One canonical URL per place, forever.** Sitemap sanity. SEO sanity. Investor-deck sanity ("here's the URL for the Auroville hub" doesn't break a year from now).
- **Backward-compatible.** P2.11 URLs ship today and become 301 redirects later. Bookmarks, social-share previews, and any flyer URLs survive.
- **Disambiguation is a first-class user experience.** When someone hits `/localities/bir` they don't see a 404 — they see a clean "which Bir?" page that helps them get to the right one. Same pattern Wikipedia uses.
- **Renamings are durable.** Belgaum → Belagavi handled by the `aliases` column; the user typing the old name still lands correctly.
- **`locality_id` (UUID) stays the join key everywhere else.** All FKs (`posts.locality_id`, `stakeholders.locality_id`, missions, etc.) keep using UUID. The slug system is exclusively for URLs.
- **`lgd_code` opens the door to government data integration.** Future Census / NFHS / ICDS / MGNREGA data joins on a stable identifier the government itself maintains.

### Negative

- **One extra Next.js catch-all route.** `/[locale]/localities/[...path]/page.tsx` replaces the current `/[locale]/localities/[slug]/page.tsx`. The dispatching logic (length-1 → bare-slug lookup; length-2+ → deep locality) lives in one server component. Acceptable.
- **A `pg_cron` job to regenerate `locality_disambiguations`.** Adds a moving part. Mitigation: also recompute on locality insert/update via trigger; the cron is a safety net, not the primary path.
- **Editorial discipline on alias entries.** When Bombay was renamed to Mumbai, the `aliases` column needs an explicit append. Process: any `localities` row update that changes `name` auto-appends the old name to `aliases` via a trigger. Editorial can add aliases explicitly for renamings that pre-date our records.
- **Cross-jurisdiction places need care.** Auroville straddles TN + Puducherry. The canonical path uses the primary parent (TN/Viluppuram) per ADR 001's "primary tree" rule; the secondary parent shows up via P2.2's `locality_relations.also_in` row. The hub page surfaces both jurisdictions in the breadcrumb labels.

### Neutral

- **Sitemap size grows.** From ~12 P2.11 entries to potentially 50k+ when seeded. Sitemap chunking (Google's 50k-URLs-per-sitemap-file rule) handled by Next.js's sitemap route segmentation. Not a problem at the scale we'll hit before P3.0.
- **Some places have legitimate multiple identities.** A Mumbai ward IS in Mumbai Suburban district AND Mumbai (the city). The primary parent picks one; users searching for the other still find it via the alias lookup.

## Implementation gating

This ADR is the **canonicalisation spec**. It does not ship code. Implementation lands in two phases:

| Phase       | Work                                                                                                                                                                                                                                                                                                                                    | Depends on                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **P2.2**    | Add `path`, `canonical_url_path`, `lgd_code`, `aliases`, `pincodes` columns to `localities`. Add `locality_disambiguations` table + trigger / pg_cron regeneration. Update validators (`localityCanonicalPath` Zod). RLS for the new table. P2.2 schema migration absorbs §A7 of the plan (added in this ADR's accompanying P2.2 edit). | This ADR.                                                                       |
| **P2.11.1** | Catch-all route `/[locale]/localities/[...path]/page.tsx`. Bare-slug dispatcher. Disambiguation page component + `noindex, follow` meta. Sitemap rewrite to emit canonical paths. 11 P2.11 pilot slugs auto-redirect via the disambiguation table.                                                                                      | P2.2 schema work landed (so the catch-all has a `canonical_url_path` to query). |

Both ship as their own PRs. None of the rest of the product needs to wait — `locality_id` stays the universal join key, so everything else continues to work against the new schema unchanged.

## References

- ADR 001 — Location Layers (the 9-layer enum that path segments mirror).
- [P2.2 locality model](../../.claude/plans/p2.2-locality-model.md) §A7 — schema work owed by this ADR.
- [P2.11 locality hub](../../.claude/plans/p2.11-locality-hub.md) — the slice this supersedes (URLs preserved via redirect).
- [P2.11.1 locality canonical paths](../../.claude/plans/p2.11.1-locality-canonical-paths.md) — implementation follow-up.
- Local Government Directory: https://lgdirectory.gov.in/
- Wikipedia disambiguation pattern (template): https://en.wikipedia.org/wiki/Wikipedia:Disambiguation
