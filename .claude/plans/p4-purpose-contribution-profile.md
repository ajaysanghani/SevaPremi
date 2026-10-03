# Human Purpose & Contribution Profile — Planning

## Context

The user wants to expand SevaPremi member profiles from the current lean model
(display name, avatar, tagline/bio, personas, primary locality) into a rich
**Human Purpose & Contribution Profile** — 14 sections covering identity,
learning journey, problems cared about, solution contributions, communities,
places, people who inspire, nature/environment, contribution stats,
opportunities sought, portfolio, personal values, lifestyle, and a wishlist.
This is meant to make a member's intent, capacity, and story visible to
others — feeding the Intent layer described in `docs/architecture.md` and the
Matching/Trust engines.

The scale (14 sections, ~80 discrete fields) collides with two repo
constraints: **Hard Rule 7** ("one module slice per session," schema beyond
the v2 freeze needs an ADR) and the **v2 DB freeze** (frozen until 2027-05,
per `docs/db-v2/freeze-checklist.md`). Research into the live schema (not
just docs) found that most of the ask is **already representable** by tables
that shipped for other reasons — this plan sequences work to capture that
free value first, and isolates the two sections that genuinely need new,
founder-reviewed schema.

## What already exists (verified against live schema, not just docs)

- **`profiles` / `profiles_i18n`** — display_name, avatar_url, personas[],
  primary_locality_id, tagline, bio. (`packages/db/src/schema/identity.ts`)
- **`profile_facets`** (shipped P3.13, ADR 015) — one row per
  `(profile_id, facet_kind)`, `facet_kind CHECK IN ('expert','innovator')`,
  typed envelope (`status`, `featured`, `headline`, `summary_md`, `tags[]`,
  `links jsonb`) + a `data jsonb` column, Zod-discriminated per facet kind
  (`packages/validators/src/profile-facet.ts`). This is the extension point
  the plan reuses — its own code comment says new facet kinds cost "a CHECK
  value + a Zod variant + a route."
- **`profile_places`** (`packages/db/src/schema/v2/c3-location.ts`) — already
  covers most of "Places": `kind` (home/work/native/vacation/other), title,
  lat/lng, localityId, isPrimary, isPublic. Far more built than expected.
- **`user_follows`** — polymorphic follow table, `entity_type` widened by
  ADR 007 to include `category`, `locality`, `tag`, `swavikas_track`,
  `mission`, `profile`, etc. This already carries "Problems I Care About"
  (category + locality follows) per the shipped pending-decision entry
  "Profile 'problems you want gone.'"
- **`action_circle_members` / `local_circle_members`** — membership,
  queryable per profile → "Communities I belong to."
- **`seva_hours_ledger`, `donation_referrals`, `points_ledger`/`wallets`** —
  real, shipped aggregation sources for contribution stats.
- **`apps/web/app/[locale]/dashboard/contributions/page.tsx`** — currently a
  static empty-state placeholder; this is where the stats rollup renders.
- **`apps/web/app/[locale]/u/[username]/`** — the live profile route tree
  (`page.tsx`, `edit/page.tsx`, `edit/actions.ts`, `edit/interests.ts`,
  `_components/InterestSection.tsx`, etc.) — new sections extend this tree.
- **`content.type`** is a closed CHECK (`problem, idea, solution_template,
story, inspiration, news`) — no `portfolio_item` value exists; reusing
  `content` for Portfolio would mean widening the busiest table in the
  schema, not a free reuse.
- **`sevaleader_availability`** — referenced only in doc comments; not
  confirmed to exist in the shipped Drizzle schema. Do not design
  "Opportunities" as a generalization of it without first confirming its
  real shape.
- **ADR 008** (Personalization Signals) established that onboarding must
  lead with concrete signals (location, categories), not abstract
  self-declaration — a 14-section purpose profile must stay strictly
  opt-in/profile-editor-driven, never inserted into onboarding.

## Section → infrastructure map

| #   | Section                      | Verdict                   | Mechanism                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ---------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Identity                     | Free (mostly shipped)     | `profiles`/`profiles_i18n`. Long-tail (mission, occupation, languages) → `purpose` facet. **Contact details are excluded from the facet** — `phone`/`email` are column-level PII (Hard Rule 10) and must never land in `profile_facets.data` (a public-when-listed jsonb with no column-level redaction). Auth already holds email/phone; any public contact surface is a separate, PII-patterned feature, out of scope here. |
| 2   | Learning Journey             | Mostly free               | SwaVikas completions for courses; rest → `purpose` facet `data`.                                                                                                                                                                                                                                                                                                                                                              |
| 3   | Problems I Care About        | Free, shipped             | `user_follows(category/locality)`. Exact category+locality pairing stays out of scope (already a separate pending-decision).                                                                                                                                                                                                                                                                                                  |
| 4   | Solution Contribution        | Free via authorship       | `solution_blueprints`/`ideas`/`content` filtered by author + `endorsements`. Self-declared tech/non-tech contributions → `purpose` facet.                                                                                                                                                                                                                                                                                     |
| 5   | Communities                  | Free (core)               | `action_circle_members`, `local_circle_members`. Aspirational/online communities → `purpose` facet.                                                                                                                                                                                                                                                                                                                           |
| 6   | Places                       | ~90% shipped              | `profile_places` — needs new `kind` values for "want to transform / aspire to visit / volunteer target."                                                                                                                                                                                                                                                                                                                      |
| 7   | People Who Inspire Me        | New, small                | Free-text list → `purpose` facet `data`.                                                                                                                                                                                                                                                                                                                                                                                      |
| 8   | Nature & Environment         | New, small                | Free-text → `purpose` facet `data` (reuse `user_follows(category)` where an env. category exists).                                                                                                                                                                                                                                                                                                                            |
| 9   | Contribution Profile (stats) | Free — pure aggregation   | `seva_hours_ledger`, `donation_referrals`, `points_ledger`, authorship counts. Zero new schema.                                                                                                                                                                                                                                                                                                                               |
| 10  | Opportunities                | New table (decided below) | See Decision 2.                                                                                                                                                                                                                                                                                                                                                                                                               |
| 11  | Portfolio                    | New table (decided below) | See Decision 3.                                                                                                                                                                                                                                                                                                                                                                                                               |
| 12  | Personal Values              | New, small                | `purpose` facet `data`.                                                                                                                                                                                                                                                                                                                                                                                                       |
| 13  | Happiness & Lifestyle        | New, small                | `purpose` facet `data`.                                                                                                                                                                                                                                                                                                                                                                                                       |
| 14  | Wishlist                     | New, small                | `purpose` facet `data`.                                                                                                                                                                                                                                                                                                                                                                                                       |

## Decisions (made with the user)

1. **Scope: v1 is reuse-only, the rest is v1.1/v2 — not all 14 sections in one push.**
   v1 = Slice A + Slice B (below), shippable with **zero schema changes**.
   v1.1 = Slice C + Slice D/E/F (the Places widen + the `purpose` facet,
   covering sections 2, 7, 8, 12, 13, 14 plus the long tail of 1/5). Slices
   G (Opportunities) and H (Portfolio) are deferred until their own mini-ADRs
   are written and reviewed — do not build them speculatively.

2. **Opportunities → a new parallel table**, not a generalization of
   `sevaleader_availability` (whose real shape is unconfirmed) and not
   folded into the `purpose` facet (it needs per-item CRUD and a discovery
   surface, which a single jsonb blob can't support well). Working name:
   `member_opportunities` (profile_id, seeking_kind ∈ {co_founder, mentor,
   volunteer, intern, employment, funding, collaborator}, description,
   status, visibility). New additive table (freeze Class A) + its own RLS +
   negative test + mini-ADR — first action item before designing it is to
   grep `supabase/migrations/` for whether `sevaleader_availability` has
   actually shipped, so the two features don't collide.

3. **Portfolio → a lighter dedicated table**, not first-class `content`
   rows. Working name: `portfolio_items` (profile_id, kind ∈ {project,
   article, video, talk, research, award, certification}, title, url,
   description, date, media). Avoids widening `content.type` (the busiest,
   most freeze-sensitive table). Simple CRUD, no inherited comments/
   reactions/endorsements — acceptable since portfolio entries are
   self-curated evidence, not discussion surfaces.

## Slice sequence (Hard Rule 7 — one end-to-end vertical per session)

**Slice A — Contribution stats (section 9).** Reuse-only, zero schema.
Build the aggregation (hours from `seva_hours_ledger`, donations from
`donation_referrals`, points, authored-content counts) and wire it into the
currently-empty `dashboard/contributions/page.tsx` plus a summary block on
`/u/[username]`. Establishes the aggregation pattern Slice B reuses.
**Visibility rule:** donation data is owner-private by default — the public
`/u/[username]` block shows only non-monetary counts ("supported N causes"),
never ₹ amounts; amounts render only on the owner's dashboard. Publishing
amounts, if ever wanted, is a later opt-in decision.

**Slice B — Problems / Communities / Solution Contribution (sections 3, 4,
5-core).** Reuse-only. Surface `user_follows(category/locality)`,
`action_circle_members`, `local_circle_members`, and authored-content
queries as new profile tabs/sections, extending the existing
`_components/InterestSection.tsx` pattern. No migration.

**Slice C — Places widen (section 6).** Mini-ADR (ADR-007-style) widening
`profile_places.kind` CHECK to add `want_to_transform`, `aspire_to_visit`,
`volunteer_target`. One migration, no backfill, no RLS change. Update
`packages/validators/src/profile-places.ts`. Good first schema slice to get
the founder-ADR pattern moving on this feature. Note: `profile_places` has a
redacting safe view (`redact_coord(lat)` per Hard Rule 10, in
`20260525000001_v2_saathi_personas_places.sql`) — the widen doesn't touch it,
but the slice's tests should re-assert the view still passes `kind` through
and redacts coordinates for the new kinds.

**Slice D — `purpose` facet, part 1 (Identity long-tail + Learning Journey +
Personal Values).** Mini-ADR widening `profile_facets.facet_kind` to add
`'purpose'` (superset widen on an already-shipped, RLS'd table — no RLS
change needed, policies key on `status`/`profile_id`/`can_moderate()`, not
`facet_kind`). Ship the first third of the `data jsonb` Zod shape +
editor/display panels. ADR must state explicitly that `purpose` is a content
facet, not a role facet — it must never feed persona derivation (per ADR 008) and must stay strictly opt-in, never part of onboarding. The ADR
enumerates the **complete** `data` envelope for all three parts (D/E/F) up
front — one reviewed Zod shape shipped incrementally, not three rounds of
shape churn. It also states the PII exclusion: no contact details, no
precise coordinates, nothing from the Hard Rule 10 column list may enter
`data`.

**Slice E — `purpose` facet, part 2 (People Who Inspire Me + Nature &
Environment).** Same table, no new migration — just new `data` sub-schema
keys + UI.

**Slice F — `purpose` facet, part 3 (Happiness & Lifestyle + Wishlist +
Communities long-tail).** Same table, no new migration — completes the
facet's `data` shape.

**Slice G — Opportunities (section 10).** First confirm
`sevaleader_availability`'s real (or non-existent) shape. Then: mini-ADR +
new `member_opportunities` table + RLS + negative test + editor + a
lightweight discovery surface (mirrors the `/solution-experts` directory
pattern).
**Status: SHIPPED 07 Jul 2026** (PR #189, ADR 019). `sevaleader_availability`
confirmed unshipped (docs-only) — recorded in the ADR. Table on Test + Live
via db-deploy (schema-parity green); section wired into the #188 shell
(rail chip + view-as safe by construction: the flipped `isOwner` drives both
fetch client and render branch). Discovery = `/members?seeking=` filter.
Owed: signed-in owner QA on prod (add ask → toggle → fulfil → directory).

**Slice H — Portfolio (section 11).** Mini-ADR + new `portfolio_items` table

- RLS + negative test + editor + display list on `/u/[username]`.

## Open items to flag in `docs/pending-decisions.md` before Slice G/H

- Whether `purpose` facet content should ever feed search/discovery (if yes,
  some `data` sub-fields get promoted to real columns later — the facet
  pattern already supports this per ADR 015 Decision C).
- Visibility granularity: current `profile_facets.status` is one value per
  row (per facet_kind), not per sub-field. If members want to show Values
  publicly but keep Wishlist private, that needs an internal visibility map
  inside `data`, decided before Slice D's Zod shape is drafted.

## UX design — one page, two lenses (view + edit unified, per-section show/hide)

### Core principle

**The public profile page IS the editor.** There is no separate edit mode or
edit page in the long run — the owner sees their own `/u/[username]` page
with inline edit affordances on every section; visitors see the same page
with private/empty sections filtered out server-side. This extends the
already-shipped `InlineProfileEditor` pattern (collapsed dashed card →
expand-in-place → save via `useTransition` → `router.refresh()`) from one
card to every section. The existing `/u/[username]/edit` page stays as a
plain-form fallback (accessibility + low-end devices) but is no longer the
primary path.

### Page anatomy

1. **Header band** (above the fold, never hidden): avatar, display name,
   tagline, primary locality, follow/save/share, personas chips. Owner sees
   a pencil on the band (existing `InlineProfileEditor`).
2. **Section rail**: sticky in-page navigation — horizontal chip rail on
   mobile (360px-first), left side rail ≥`lg`. One chip per visible section,
   scroll-spy highlights the active one. 14 sections is a long page; the
   rail is the map. Owner's rail also shows dimmed chips for hidden/empty
   sections (with an eye-off / dashed style) so they can jump to them;
   visitors' rail lists only visible sections.
3. **Sections** render in a fixed canonical order (the 14-section order from
   this plan), each an independent streaming server component
   (`<Suspense>` + `SectionSkeleton`, the pattern `page.tsx` already uses
   for circles). Each section is an `<section aria-labelledby>` with an
   `h2` via the shared `SectionHeader`.

### The three section states (owner lens)

| State           | Owner sees                                                                                   | Visitor sees              |
| --------------- | -------------------------------------------------------------------------------------------- | ------------------------- |
| Filled + public | Content + hover/focus-revealed `Edit` + `Hide` controls in the `SectionHeader` row           | Content                   |
| Filled + hidden | Content at reduced opacity inside a "Hidden — only you can see this" banner + `Show` control | Nothing (server-filtered) |
| Empty           | `EmptyStateCoach` card with persona-shaped copy + one CTA ("Add the people who inspire you") | Nothing (server-filtered) |

Rules:

- **Never render an empty section to a visitor** — the existing
  `ProfileCirclesSection` already does `return null` for visitors; keep
  that contract for all 14 sections. A sparse profile looks intentional,
  never broken.
- **Hidden means server-side stripped, not CSS-hidden.** Visibility is
  resolved in the server component before render; private data never ships
  in the HTML payload. (This matters — `revalidate = 300` ISR caches the
  anon shell.)
- **Edit-in-place, one section at a time.** Clicking `Edit` swaps that
  section's body for its editor (client component), keeping the rest of the
  page in view mode. On mobile, when a section is dirty, save/cancel render
  in the shared `StickyActionBar` (thumb-reachable, ≥44px targets). Only
  one section may be in edit mode at a time; opening another prompts to
  save/discard the dirty one.
- **Optimistic + forgiving**: save via `useTransition` + server action,
  inline field-level Zod errors, "Saved ✓" flash (the 2s pattern
  `InlineProfileEditor` already uses), Escape/Cancel restores initial
  values.

### Show/hide model (maps 1:1 to the schema in this plan)

- **Per-section toggle** — an eye/eye-off `Show on profile` switch in each
  section's header (owner only). Labelled switch (`role="switch"` +
  `aria-checked` + visible text), never icon-only.
- Backing storage, per section type:
  - `purpose`-facet sections (Learning, Inspirations, Nature, Values,
    Lifestyle, Wishlist, Identity long-tail) → a `visibility` map inside
    the facet's `data` jsonb: `{ [sectionKey]: 'public' | 'private' }`.
    **This resolves the open item above: per-section visibility is a
    binary public/private map inside `data`, decided now so Slice D's Zod
    shape includes it from day one.** The row-level `status` remains the
    master switch (set `hidden` → the whole facet disappears publicly).
  - Places → `profile_places.is_public` (already exists per-row; the
    section toggle batches it).
  - Problems / Communities / Solution Contribution → follows and
    memberships are public by design (ADR 007/008); the section toggle
    only controls whether the _profile page section_ renders, stored in
    the `purpose` facet `visibility` map under keys like
    `'problems_section'`. It does not make follows private elsewhere —
    the toggle's helper text must say this plainly ("People can still see
    your follows on the things you follow").
  - Contribution stats → counts public by default; ₹ amounts always
    owner-only (decided in Slice A above); section hideable via the same
    map.
- **Preview as visitor** — a `View as: [You | Visitor]` segmented control
  at the top of the page (owner only). Renders the exact visitor output
  (same server path with an `asVisitor` flag), not a simulation. This is
  the single highest-trust feature of the whole UX: nobody publishes a
  purpose profile without being able to check what strangers see.

### Progressive disclosure & profile strength

- New members see only the header + 3–4 seeded coaching cards (Problems,
  Communities, Contribution) — not 14 empty cards. An "Add more sections"
  affordance at the page bottom opens a sheet listing the remaining
  sections with one-line descriptions; picking one scrolls to its coach
  card. This honors ADR 008: the full 14-section canvas is pull, not push,
  and never part of onboarding.
- A quiet **profile strength** indicator (thin progress bar + "6 of 14
  sections") sits in the owner's rail — informational, no streaks, no
  nagging notifications.

### Accessibility (Hard Rule 9 floor)

- Every control keyboard-reachable; edit toggle is a `<button
aria-expanded>`; focus moves to the first field on edit open and back to
  the toggle on cancel/save.
- Visibility switches: `role="switch"`, visible label, 4.5:1 contrast in
  both states.
- Section rail is a `<nav aria-label="Profile sections">` with anchor
  links — works without JS; scroll-spy is enhancement only.
- Reduced-motion: skeleton pulse and saved-flash respect
  `prefers-reduced-motion`.

### Component inventory (what to build vs reuse)

- Reuse: `SectionHeader`, `Chip`, `EmptyStateCoach`, `StickyActionBar`
  (all in `packages/ui`), `InlineProfileEditor` save/cancel/dirty idiom,
  `SectionSkeleton` + Suspense streaming from `page.tsx`.
- New in `packages/ui` (dumb): `ProfileSectionShell` (header row + edit/
  visibility slot + hidden-banner variant — **still not built**), `SectionRail`
  (chip rail + scroll-spy — **shipped**), `VisibilityToggle`, `ProfileStrengthMeter`.
- New in `apps/web/.../u/[username]/_components`: one `<X>Section` server
  component + one `<X>Editor` client component per section, plus
  `ViewAsToggle` (**shipped**).
- UX ships with its slice: Slice A/B build the shell (`ProfileSectionShell`,
  `SectionRail`, view-as toggle) since even reuse-only sections need it;
  the per-section editors arrive with their slices (C–F).
  **Status:** `SectionRail` + `ViewAsToggle` shipped on
  `feat/p4-profile-section-rail-view-as` (server-filtered view-as via
  `?view=visitor`, `isOwner` flips one flag that every existing owner-only
  branch already keyed off). `ProfileSectionShell` (the per-section header/
  edit/visibility wrapper) is still open — sections today each inline their
  own header/edit affordances rather than sharing one shell component.

## File paths

- `packages/db/src/schema/identity.ts` — `profileFacets` (CHECK widen, Slice D)
- `packages/db/src/schema/v2/c3-location.ts` — `profilePlaces` (CHECK widen, Slice C)
- `supabase/migrations/` — new migration per widen/table, following
  `20260625000005_p3_13_profile_facets.sql` naming convention
- `packages/validators/src/profile-facet.ts` — extend `FACET_KINDS` +
  discriminated union (Slice D/E/F)
- `packages/validators/src/profile-places.ts` — extend `placeKind` enum (Slice C)
- `apps/web/app/[locale]/u/[username]/page.tsx` + `_components/` — new
  display panels per section
- `apps/web/app/[locale]/u/[username]/edit/{page.tsx,actions.ts,interests.ts}`
  — new editor panels/actions, following the existing `interests.ts` pattern
- `apps/web/app/[locale]/dashboard/contributions/page.tsx` — replace the
  empty-state placeholder (Slice A)
- `docs/adr/` — new mini-ADRs numbered after 016: Places widen (Slice C),
  `purpose` facet (Slice D), Opportunities table (Slice G), Portfolio table
  (Slice H)

## Mini-ADR drafts (ready for founder review; file under docs/adr/ when approved)

### Draft ADR 017 — `profile_places.kind` widen (Slice C)

> **Status:** Draft · **Decided by:** Ajay (founder) · **Builds on:** ADR 006/007
> (superset-widen precedent), `20260525000001_v2_saathi_personas_places.sql`.
>
> **Context.** The Purpose & Contribution Profile's Places section needs three
> aspirational place kinds beyond the shipped five. `profile_places.kind` has a
> closed CHECK (`home, work, native, vacation, other`); DB v2 is frozen.
>
> **Decision.** Widen the CHECK to a superset, adding exactly
> `'want_to_transform'`, `'aspire_to_visit'`, `'volunteer_target'`. One
> migration (`DROP CONSTRAINT … ADD CONSTRAINT … NOT VALID` + `VALIDATE`), no
> backfill, no column change. `packages/validators/src/profile-places.ts`
> `placeKind` enum gains the same three values in the same PR.
>
> **Not authorised:** no new tables/columns; no RLS change (existing policies
> key on `profile_id`/`is_public`); no other kind values. The redacting safe
> view (`redact_coord`) is untouched — tests re-assert coordinate redaction
> holds for the new kinds.
>
> **Rollback:** re-narrow the CHECK once no rows use the new values.

### Draft ADR 018 — `profile_facets.facet_kind` += `'purpose'` (Slice D)

> **Status:** Draft · **Decided by:** Ajay (founder) · **Builds on:** ADR 015
> (`profile_facets` envelope + "new facet kinds cost a CHECK value + a Zod
> variant + a route"), ADR 008 (concrete-before-abstract onboarding).
>
> **Context.** Eight sections of the Purpose & Contribution Profile (identity
> long-tail, learning journey, people who inspire, nature & environment,
> personal values, lifestyle, wishlist, communities long-tail) are
> self-authored free-text/list data with no existing home. `profile_facets`
> was designed for exactly this extension.
>
> **Decision.** Widen `profile_facets.facet_kind` CHECK from
> `('expert','innovator')` to add `'purpose'`. One migration, superset widen,
> no backfill, no RLS change (policies key on `status`/`profile_id`/
> `can_moderate()`, not `facet_kind`). PK `(profile_id, facet_kind)` means one
> `purpose` row per member carries the whole long tail.
>
> **`data` envelope (complete, enumerated now; shipped incrementally over
> Slices D/E/F):** a Zod object with optional sub-objects `identity_extras`
> (life_purpose, occupation, languages), `learning` (topics_learning,
> topics_wanted, skills_have, skills_wanted, books, mentors_freeform),
> `inspirations` (people: array of {name, category, note}), `nature` (causes,
> practices), `values` (core_values, principles, habits), `lifestyle`
> (hobbies, sports, practices, music, travel_style, food), `wishlist`
> (dreams, bucket_list, life_goals, legacy), `communities_extras`
> (loved_living_in, aspire_to_live_in, online), plus `visibility`:
> `Record<sectionKey, 'public' | 'private'>`. All arrays bounded (max 20
> items, 200 chars each) mirroring the expert/innovator caps.
>
> **Constraints stated explicitly:**
>
> - `purpose` is a **content facet, not a role facet** — no
>   `FACET_PERSONA['purpose']` mapping; it must never feed persona derivation
>   or appear in onboarding (ADR 008).
> - **PII exclusion:** nothing from the Hard Rule 10 column list (phone,
>   email, full_address, precise_geo, DOB, ID digits) may enter `data`; the
>   Zod schema rejects unexpected keys (`.strict()`).
> - Per-section privacy is the `visibility` map inside `data`; the row-level
>   `status` stays the master switch.
>
> **Not authorised:** no new tables; no changes to envelope columns; no other
> facet kinds. Search/discovery indexing of `data` sub-fields is out of scope
> — if wanted later, promote fields to real columns per ADR 015 Decision C.
>
> **Rollback:** re-narrow the CHECK once no `purpose` rows exist.

## Verification

- Each schema slice (C, D, G, H) ships its RLS policy + ≥1 negative test in
  the same PR (Hard Rule 1), plus a happy-path test asserting the new
  row/value round-trips.
- Each UI slice: run `pnpm lint && pnpm format && pnpm typecheck`, then
  exercise the new profile editor + public view via the `preview_*` tools
  (not `pnpm dev` from Bash) — fill in the section, save, reload as the
  profile owner and as a signed-out visitor to confirm the `status`/`is_public`
  visibility gates behave.
- Confirm every new route/section declares `personas: Persona[]` (Hard Rule 11) and that CTA registry snapshot tests still pass unchanged (this
  feature should not introduce new CTAs by itself).
- Before Slice G: `grep -r sevaleader_availability packages/db/src
supabase/migrations` to settle whether it exists before designing around it.
