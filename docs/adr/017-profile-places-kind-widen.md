# ADR 017 — `profile_places.kind` widen (aspirational place kinds)

> **Status:** Accepted · 06 Jul 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 006](006-missions-first-class-entity.md) / [ADR 007](007-member-profile-polymorphic-widenings.md) (superset-widen precedent), `20260525000001_v2_saathi_personas_places.sql` (the table + safe view this widens)
> **Freeze waiver:** yes — one CHECK-constraint superset widen on an existing table during the v2 freeze (to 2027-05).

## Context

The Purpose & Contribution Profile's Places section lets a member say not just
where they live and serve, but which places they want to transform, aspire to
visit, and want to volunteer in. `profile_places` already models per-profile
saved locations (`kind`, `title`, precise geo behind the `profile_places_safe`
redacting view per HR10), but its `kind` CHECK is closed over
`home, work, native, vacation, other` — and DB v2 is frozen.

## Decision

Widen the `profile_places_kind_check` CHECK to a superset, adding exactly:

- `'want_to_transform'` — a place the member wants to change
- `'aspire_to_visit'` — a place the member aspires to experience
- `'volunteer_target'` — a place the member wants to volunteer in

One migration (`DROP CONSTRAINT … ADD CONSTRAINT … NOT VALID` +
`VALIDATE CONSTRAINT`), a superset of the old list, so every existing row
already satisfies it. **No backfill, no column change, no data rewrite.**
`packages/validators/src/profile-places.ts` `placeKind` gains the same three
values in the same PR (HR2 lockstep).

## What this ADR does NOT authorise

- No new tables, no new columns, no RLS change — existing policies key on
  `profile_id`/`is_public` and are untouched.
- The `profile_places_safe` view is untouched; it passes `kind` through and
  keeps coarsening coordinates. The widen migration's pgTAP test re-asserts
  redaction holds for rows using the new kinds.
- No other kind values. A future kind needs its own (equally small) ADR.

## Why not the alternatives

| Option                                                      | Why rejected                                                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| New `profile_aspirational_places` table (Class A, no widen) | Duplicates an existing, RLS'd, PII-safe table for data of identical shape; splits the member's places across two tables and two editors. |
| Store aspirations in the `purpose` facet jsonb (ADR 018)    | Loses geo, locality linkage, and the safe-view PII machinery that places already have.                                                   |
| Defer to freeze lift (2027-05)                              | Blocks a profile section for ~10 months over a non-destructive IN-list edit.                                                             |

## Rollback

Re-narrow the CHECK to the original five values — possible once no rows use
the new kinds.
