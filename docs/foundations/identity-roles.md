# Identity & Roles

> **For the enforced role → capability map, see
> [governance/roles-and-permissions.md](../governance/roles-and-permissions.md).** This page
> describes the persona / badge / role _concept_ and predates the v2 cutover — its table names
> (`moderator_roles`, an `editorial` role) are v1; v2 uses `platform_roles` + `content_admin`.

## Purpose

Single auth layer that resolves a viewer into one or more **personas** (self-declared, drive CTAs) and zero or more **roles** (granted, drive permissions). Same user can hold many personas, hold authority badges, sit on a council seat, and operate a revenue unit — all without forking accounts.

## Owns

- Supabase Auth (`auth.users`)
- `profiles` (display, personas[], default_persona, default_locality_id)
- `persona_definitions` (operator-tunable persona catalog; see `system_config`)
- `authority_credentials` (granted badges, scope, evidence_url, verified_by)
- `moderator_roles` (super*admin, steward, unit_admin*<unit>, saathi_admin, editorial)
- `council_seats` (which council × which user × which term)
- `user_trust_metrics` (computed nightly)

## Tables (v2 clusters 1 + 2)

- `profiles`, `authority_credentials`, `user_trust_metrics`, `moderator_roles`, `persona_definitions`, `council_seats` — see [db-v2/tables.md](../db-v2/tables.md)

## Contract

- A persona is **self-declared and free**. Anyone can hold any persona.
- An authority badge is **granted and audited**. Editorial verifies; revocation creates a new row, never DELETE.
- A role is a **per-unit operator grant**: `unit_admin_<slug>` gives `/admin/<slug>` access via RLS. `super_admin` is cross-unit. `steward` is cross-unit moderation only.
- A council seat is **term-bound** with `seat_started_at` + `seat_ended_at`. Past members stay queryable.

## Used by

- Every route (persona-aware UX, hard rule 11)
- [CTA registry](../../apps/web/lib/cta/registry.ts) for Smart Visibility
- All `/admin/<unit>` surfaces for role gating
- [governance/councils.md](../governance/councils.md) for seat assignment
- [governance/super-admin.md](../governance/super-admin.md) for role grants UI

## Operator-tunable values

Live in `system_config` table; edited via super-admin UI (not deploy).

- Persona catalog (slug, label, icon, default_cta_set)
- Affiliate invite points (default 10)
- Council term length (default 24 months)

## Open questions

- Trust-score formula (deferred — see [pending-decisions.md](../pending-decisions.md))
- Authority-badge enum width (currently 16; frozen until editorial reports >5 valid/mo not fitting)
