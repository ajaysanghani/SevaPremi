# ADR 018 — `profile_facets.facet_kind` += `'purpose'` (Purpose & Contribution Profile long-tail)

> **Status:** Accepted · 07 Jul 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 015](015-solution-marketplace-freeze-waiver.md) (the `profile_facets` envelope — "new facet kinds cost a CHECK value + a Zod variant + a route"), [ADR 008](008-personalization-signals.md) (concrete-before-abstract onboarding), [ADR 017](017-profile-places-kind-widen.md) (sibling widen for Places)
> **Freeze waiver:** yes — one CHECK-constraint superset widen on an existing table during the v2 freeze (to 2027-05).

## Context

Eight sections of the Purpose & Contribution Profile (identity long-tail,
learning journey, people who inspire, nature & environment, personal values,
lifestyle, wishlist, communities long-tail) are self-authored free-text/list
data with no existing home. `profile_facets` (P3.13, ADR 015) was designed for
exactly this extension: one row per `(profile_id, facet_kind)`, a typed
envelope (`status`, `headline`, `summary_md`, `tags[]`, `links`) plus a
`data jsonb` column validated by a Zod discriminated union on `facet_kind` —
but its CHECK is closed over `('expert', 'innovator')`, and DB v2 is frozen.

## Decision

Widen the `profile_facets_facet_kind_check` CHECK from
`('expert', 'innovator')` to add exactly `'purpose'`. One migration
(`DROP CONSTRAINT … ADD CONSTRAINT … NOT VALID` + `VALIDATE CONSTRAINT`), a
superset of the old list, so every existing row already satisfies it. **No
backfill, no column change, no RLS change** — policies key on
`status` / `profile_id` / `can_moderate()`, not `facet_kind`. The PK
`(profile_id, facet_kind)` means one `purpose` row per member carries the
whole long tail.

## `data` envelope — complete, enumerated now; shipped incrementally over Slices D/E/F

`purposeFacetData` (in `packages/validators/src/profile-facet.ts`) is a
`.strict()` Zod object whose sub-objects are all optional and all `.strict()`.
Scalars are bounded strings; every array is bounded **max 20 items × 200
chars per item**, mirroring the expert/innovator caps.

| Sub-object           | Fields                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| `identity_extras`    | `life_purpose` (≤500), `occupation` (≤200), `languages[]`                                                   |
| `learning`           | `topics_learning[]`, `topics_wanted[]`, `skills_have[]`, `skills_wanted[]`, `books[]`, `mentors_freeform[]` |
| `inspirations`       | `people[]` of `{ name (≤200), category? (≤200), note? (≤200) }`                                             |
| `nature`             | `causes[]`, `practices[]`                                                                                   |
| `values`             | `core_values[]`, `principles[]`, `habits[]`                                                                 |
| `lifestyle`          | `hobbies[]`, `sports[]`, `practices[]`, `music[]`, `travel_style[]`, `food[]`                               |
| `wishlist`           | `dreams[]`, `bucket_list[]`, `life_goals[]`, `legacy` (≤500)                                                |
| `communities_extras` | `loved_living_in[]`, `aspire_to_live_in[]`, `online[]`                                                      |

plus a per-section **`visibility` map**: `Record<sectionKey, 'public' | 'private'>`,
where `sectionKey` is closed over the 8 sub-object keys above **plus** four
render-toggle keys for the reuse-only profile sections —
`problems_section`, `solution_contribution_section`, `communities_section`,
`contribution_section` (those toggles control only whether the profile _page
section_ renders; they never make follows/memberships private elsewhere).
A missing key means **private** — per-section visibility is opt-in.

Visibility semantics, stated plainly: the map is app-level render filtering.
The row-level `status` remains the master switch **and the API-level privacy
boundary** — RLS exposes the row publicly only when `status = 'listed'`, and
the server action derives `status`: `listed` iff at least one **content
section** is both non-empty and toggled `'public'`, else `draft` (empty
sections and the reuse-section render toggles never count), so a member with
every section toggled off has a row that is not publicly readable at all.
Within a listed row, sections marked `'private'` are stripped server-side
before render but remain row-readable via the API; members who want hard
privacy for a section leave it empty or keep the whole facet unlisted. The
derivation lives in `apps/web/lib/profile/purpose.ts`, and the purpose facet
has a **single writer** (`u/[username]/purpose-actions.ts`) —
`profileFacetUpsertInput` deliberately has no `purpose` arm, so no other
code path can set `status` on a purpose row directly.

## Constraints stated explicitly

- **`purpose` is a content facet, not a role facet.** There is no
  `FACET_PERSONA['purpose']` mapping — it must never feed persona derivation,
  and it never appears in onboarding (ADR 008: onboarding leads with concrete
  signals, not abstract self-declaration). The purpose profile is strictly
  opt-in, profile-editor-driven.
- **PII exclusion (Hard Rule 10).** Nothing from the HR10 column list —
  `phone`, `email`, `full_address`, `precise_geo`, `aadhaar_last4`,
  `pan_last4`, `bank_account_last4`, `dob` — may enter `data`. The Zod schema
  is `.strict()` at every level, so unexpected keys are rejected rather than
  silently stored; no declared field is contact- or ID-shaped.
- Per-section privacy is the `visibility` map inside `data`; the row-level
  `status` stays the master switch (see semantics above).

## What this ADR does NOT authorise

- No new tables; no changes to the envelope columns; no other facet kinds. A
  future kind needs its own (equally small) ADR.
- No search/discovery indexing of `data` sub-fields — if wanted later,
  promote fields to real columns per ADR 015 Decision C.
- Marketplace surfaces (`/solution-experts`, `/solution-innovators`, sitemap,
  marketplace search) stay expert/innovator-only — their queries filter
  `facet_kind` explicitly in the same PR so a listed `purpose` row never
  leaks into a directory or sitemap URL.

## Why not the alternatives

| Option                                          | Why rejected                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| New `profile_purpose` table (Class A, no widen) | Duplicates an existing, RLS'd envelope built for exactly this; ADR 015 priced new kinds at "a CHECK value + a Zod variant + a route." |
| One facet row per section (8 new kinds)         | Explodes the kind list, multiplies rows/queries, and per-section visibility is already solved by the `visibility` map.                |
| Real columns per field (~30 columns)            | Freeze-hostile, migration-heavy, and the fields are display-only long-tail — exactly what `data jsonb` is for.                        |
| Defer to freeze lift (2027-05)                  | Blocks eight profile sections for ~10 months over a non-destructive IN-list edit.                                                     |

## Rollback

Re-narrow the CHECK to `('expert', 'innovator')` — possible once no
`purpose` rows exist.
