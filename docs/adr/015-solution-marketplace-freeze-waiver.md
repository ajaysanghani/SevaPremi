# ADR 015 — Solution Marketplace freeze waiver (scoped, enumerated)

> **Status:** Accepted · 25 Jun 2026
> **Decided by:** Ajay (founder)
> **Implements:** [.claude/plans/p3.13-solution-marketplace.md](../../.claude/plans/p3.13-solution-marketplace.md)
> **Builds on:** [ADR 006](006-missions-first-class-entity.md) (scoped-waiver precedent), [ADR 014](014-solution-blueprints-commerce.md) (P3.12 blueprint commerce), [content-traits](../foundations/content-traits.md), [identity-roles](../foundations/identity-roles.md)
> **Freeze waiver:** yes — adds 5 tables + 5 additive columns + generalizes one column-set during the v2 freeze (to 2027-05).

> **Numbering note:** the P3.13 plan drafted this as "ADR 014", but `014` was already taken by the P3.12 blueprint-commerce ADR (and is cited by the live `blueprint_section` / `blueprint_listing` validators as "ADR 014 Decision D"). Per the phase-numbering rule (claim the next free slot; never overwrite a shipped artifact) this waiver is **ADR 015**. The plan + memory record the 014→015 correction.

## Context

P3.13 turns `/blueprints` from a flat list into a **Solution Marketplace** — an umbrella surface (`/solution-marketplace`) over a faceted blueprint gallery (`/solution-blueprints`), an **Experts** directory, and an **Innovators** directory, with blueprints rendered as a structured 18-section tree rather than a flat `.md`. Identity gains opt-in **facets** (Expert / Innovator / future) as rows in **one** `profile_facets` table keyed by the member's own `profile_id` — mirroring how `stakeholders` is one `kind`-discriminated table for orgs.

DB v2 is **frozen** (22 May 2026 → ~2027-05). The freeze-checklist forbids new tables / new CHECK values / shape changes on existing tables without a founder-blessed, scoped ADR. P3.13 needs a bounded set of additive schema. This ADR is that single umbrella waiver; it enumerates **exactly** what P3.13 may add and nothing more. Anything beyond this list needs its own ADR.

## Decision A — Scope of the waiver (exhaustive)

**5 new tables** (each ships RLS + ≥1 negative test in the same PR, Hard Rule 1; `GRANT SELECT TO anon, authenticated` per the v2 grant-coverage rule):

| Table                         | Purpose                                                                                                                                                         | Slice |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `profile_facets`              | One row per `(profile_id, facet_kind ∈ {expert,innovator,…})` — opt-in member facets; typed envelope columns + `data jsonb` (Zod discriminated on `facet_kind`) | 6     |
| `problem_solution_blueprints` | M:N problem ↔ blueprint mapping (`addresses` / `recommended`)                                                                                                   | 5     |
| `blueprint_innovators`        | M:N blueprint ↔ innovator-facet member ("powered by")                                                                                                           | 8     |
| `blueprint_collections`       | Curated bundles                                                                                                                                                 | 9     |
| `blueprint_collection_items`  | Collection ↔ blueprint join                                                                                                                                     | 9     |

**5 additive columns** on `solution_blueprint_details` (Slice 0): `tagline text`, `cover_bucket text`, `cover_key text`, `cover_visibility text` (CHECK `public|private|pii`), `action_circle_count integer not null default 0`. Pure `ADD COLUMN` with defaults — no backfill, no shape change.

**1 generalization** of `blueprint_sections` (Slice 2): the closed 7-value `section_kind` CHECK becomes an open `section_key text`, plus additive `parent_section_id uuid` (tree), `block_kind text` (`prose|asset|reference`), `data jsonb`, `status text`. The 7 existing kinds are migrated onto `section_key`s **in the same migration** (data-preserving; a happy-path test asserts every old row maps). Keeps `body_md`, `position`, `is_premium`, `blueprint_content_id`.

**Plus:** read-only views (`blueprint_card_view`, facet-count helpers), FTS additions, and an `action_circle_count` maintenance trigger (Slice 4) — additive, no existing shape change.

**Out of scope (needs its own ADR):** the Reusable Knowledge Hierarchy (Playbook / SOP / Template / Toolkit / Knowledge-Base as first-class `content` types + `blueprint_assets` M:N + AI-draft + an editable-outline table) is deferred to **P3.14**.

## Decision B — No new polymorphic CHECK values; reuse `entity_type='content'`

Blueprints are `content` rows (`type='solution_blueprint'`). Every polymorphic accessory (tags, media, reactions, endorsements, follows, comments, impact_metrics) already keys blueprints via `entity_type='content'`. P3.13 adds **no** new value to any polymorphic CHECK — unlike ADR 006, which had to widen 8 CHECKs for `mission`. This keeps the waiver strictly additive (new tables/columns) with zero superset-swaps on existing constraints.

### Enum resolutions (the two §2 inconsistencies the scouts flagged, verified against the live migrations)

1. **`endorsements.entity_type`** — the CHECK (`20260523000003_v2_c2_authority.sql`) allows exactly `('content','action_circle','organization','stakeholder')`. It does **not** allow `'solution_blueprint'`. **Resolution: blueprints are endorsed via `entity_type='content'`** (the blueprint's content id). No CHECK change. The trust UI reads endorsements where `entity_type='content' AND entity_id=<blueprint content id>`.

2. **`solution_blueprint_details.workflow_state`** — the CHECK (`20260523000005_v2_c4_content.sql`, table created as `solution_details`, renamed in `20260622000001`) allows exactly `('draft','in_review','active','rejected','archived')`. **Resolution: this is canonical**; `'active'` is the published/live state and `verified_at IS NOT NULL` is the "verified" badge signal. The Zod `SOLUTION_BLUEPRINT_STATUSES` already mirrors this set and is held in lockstep by `packages/db/.../validator-trigger-parity.test.ts`. No change.

## Decision C — `profile_facets.data` is jsonb, Zod-validated (Hard Rule 2 holds)

Common, queried/RLS'd fields (`status`, `featured`, `headline`, `summary_md`, `tags[]`, `links`) are real columns; facet-specific long-tail lives in `data jsonb`, validated by a discriminated-union Zod schema keyed on `facet_kind`. RLS gates only on real columns. Any field needing a DB CHECK or its own index is promoted to a real column (still inside this waiver, since it's an additive column on a table this ADR already authorises).

## Decision D — Edit rights reuse the P3.1 Slice 2b pattern

Member / Expert / Innovator profile pages render an **Edit** button gated on `owner || super_admin || editorial`; RLS mirrors the gate; non-owner edits write to `audit_log` (PII-redacted). Editorial = `content_admin` + `super_admin` (matching P3.1 Slice 2b) unless the founder widens it. No new mechanism.

## Consequences

**Positive** — One enumerated waiver covers the whole phase; reviewers can diff any P3.13 migration against this list. Reusing `entity_type='content'` means blueprints inherit the full engagement/trust plumbing with zero CHECK swaps. The facets-in-one-table choice means future facet kinds (Mentor, Donor…) cost a `facet_kind` value + a Zod variant + a route — **no migration**.

**Negative / risks** — A real freeze exception that sets a precedent. **Mitigation:** scoped strictly to the enumerated 5 tables + 5 columns + the `blueprint_sections` generalization; the Reusable Knowledge Hierarchy explicitly needs its own ADR. `profile_facets.data` is jsonb (not DB-typed). **Mitigation:** Zod discriminated union + validator tests; promote any CHECK/index-needing field to a column.

**Neutral** — `blueprint_sections` generalization is the only change to an existing table's shape; it is data-preserving and test-asserted. The `entity_status`-style social-proof counters (`action_circle_count`) are trigger-maintained with a nightly reconcile (Slice 4), mirroring `adopted_count`.

## Revisit / rollback

- **Revisit** if the marketplace needs a 6th table or a new polymorphic value — that needs a new ADR, not an extension of this one.
- **Rollback** of any single object = drop the table/column/view (additive, so no data migration to reverse beyond the `blueprint_sections` generalization, whose down-migration re-narrows `section_key` to the 7-value CHECK after mapping back).

## References

- Plan: [.claude/plans/p3.13-solution-marketplace.md](../../.claude/plans/p3.13-solution-marketplace.md)
- [ADR 006](006-missions-first-class-entity.md) — scoped-waiver precedent (mission parity).
- [ADR 014](014-solution-blueprints-commerce.md) — P3.12 blueprint commerce (the base this builds on).
- [db-v2/freeze-checklist.md](../db-v2/freeze-checklist.md) — the rule this ADR scopes an exception to.
