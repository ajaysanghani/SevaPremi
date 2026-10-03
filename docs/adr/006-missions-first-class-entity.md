# ADR 006 — Missions as a first-class entity (dedicated table + polymorphic peer of Action Circles)

> **Status:** Accepted · 05 Jun 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [db-v2 freeze](../db-v2/freeze-checklist.md), [content-traits](../foundations/content-traits.md), C8 (`action_circles`) · **Implements:** [.claude/plans/p3.3-mission-projects-directory.md](../../.claude/plans/p3.3-mission-projects-directory.md)

## Context

Mission Projects need to ship (the strategic parent of Action Circles — National/State/District programmes). Two design questions blocked the plan:

1. **Is a Mission its own table, or a `content` row with `type='mission'`?**
2. **How does a Mission get followers, comments, tags, metrics, stakeholders, and endorsements** when `mission` appears in **none** of the polymorphic CHECK constraints, and DB v2 is **frozen** (21 May 2026 → ~21 May 2027; the freeze-checklist forbids "a new enum value that requires editing a CHECK constraint on an existing table")?

The forward blueprint already lists `missions` in **Cluster 8** (`RENAME ← campaigns`), a sibling of `action_circles`, with a P-P-N-C governance overlay (`mission_governance`, `ppnc_participation`, `government_cap_log`, …) FK-ing **to** `missions`. The frozen `content.type` CHECK is `problem | idea | solution_template | story | inspiration | news` — mission was deliberately left out.

Verified against the migrations: `mission` is absent from the CHECKs on `comments`, `user_follows`, `media`, `entity_tags`, `endorsements`, `entity_stakeholders`, `impact_metrics`, `stage_transitions`, and `embeddings.subject_type`. Three accessory columns — `reactions.entity_type`, `flags.entity_type`, `moderation_actions.entity_type` — carry **no** CHECK (free text). `action_circle`, by contrast, is a member of every CHECK-gated set above.

## Decision A — Missions are a dedicated C8 table, not a `content` type

`missions` is its own table, modelled on `action_circles` conventions (lean dedicated-table header: `name`, `description_md`, storage-triple cover, `status text` + CHECK, `current_stage` / `stage_entered_at`, counters, `created_by`, `deleted_at`), **not** the content-traits atom header. It is **not** a `content.type` value; `content.type` stays frozen as-is.

Rationale: the blueprint already specifies it; the governance overlay FKs to a real `missions` table; the entire Action layer is dedicated tables while `content` is the atom store (the millions-tier); a Mission's shape (scope_layer, owner, replication lineage, child aggregation) is not an atom; and routing it through `content` would itself edit the frozen `content.type` CHECK with no benefit.

## Decision B — Promote `mission` to a first-class polymorphic entity, peer to `action_circle`

Wherever `action_circle` is an allowed polymorphic value, `mission` becomes one too. This is the consistent choice (a Mission engages exactly like an Action Circle) and removes all "roll-up special-casing."

**Free-text columns — no schema change, works by data:**

| Table                | Column        | Action                                     |
| -------------------- | ------------- | ------------------------------------------ |
| `reactions`          | `entity_type` | insert `'mission'` rows (like/save/share)  |
| `flags`              | `entity_type` | insert `'mission'` rows (report a Mission) |
| `moderation_actions` | `entity_type` | insert `'mission'` rows                    |

**CHECK widenings — add `'mission'` to the IN-list (9):**

`comments.commentable_type` · `user_follows.entity_type` · `media.entity_type` · `entity_tags.entity_type` · `endorsements.entity_type` · `entity_stakeholders.entity_type` · `impact_metrics.entity_type` · `stage_transitions.entity_type` · `embeddings.subject_type`.

**Function arm:** `auth_can_see(entity_type, entity_id)` gains a `mission` branch (visible when `status='published' AND deleted_at IS NULL`). This is a **function update**, which the freeze permits, and it powers RLS reads for reactions/flags/media/comments/follows on missions.

### Migration is non-destructive

Each widen is `ALTER TABLE … DROP CONSTRAINT … ADD CONSTRAINT … CHECK (… IN (…, 'mission'))` — a **superset** of the old list, so every existing row already satisfies it (use `ADD CONSTRAINT … NOT VALID` then `VALIDATE CONSTRAINT` to avoid a long lock if needed). **No backfill, no column change, no data rewrite.** Ships as one migration in **Slice 1** of the plan, alongside the `missions` create, so every downstream engagement surface "just works." `GRANT SELECT` to `anon, authenticated` on `missions` in the same migration (per the v2-grants rule).

## Freeze waiver

This is a deliberate, founder-blessed exception to the v2 freeze / CLAUDE.md Hard Rule 7. Justification: the freeze exists to prevent **backfills and breakage**; widening an IN-list to a superset is neither. The exception is scoped **strictly to the single value `mission`** reaching parity with `action_circle` — it authorises no other new polymorphic values. The freeze-checklist and runbook get a pointer to this ADR when the Slice 1 migration lands.

## Why not the alternatives

| Option                                                                        | Why rejected                                                                                                                                                                                           |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Mission as `content.type='mission'`**                                       | Muddies the content atom store with a programme; still edits a frozen CHECK (`content.type`) **and** `user_follows`; contradicts the blueprint and the governance FKs; bloats the millions-tier table. |
| **Engagement-only widen** (`comments` + `user_follows`), roll-up for the rest | Leaves a Mission a "half-citizen" — followable/commentable but not directly taggable/endorsable/metered, unlike `action_circle`. Inconsistent, and forces roll-up special-casing forever.              |
| **Additive shadow tables** (`mission_followers`, `mission_comments`, …)       | Freeze-safe but bypasses the shared moderation pipeline (`flags`/`moderation_actions`), fragments notifications/feed, and accumulates N parallel tables.                                               |
| **Roll-up only, no waiver**                                                   | Cannot serve followers/comments at all — those are about the Mission itself and do not aggregate from children.                                                                                        |

## Consequences

### Positive

- A Mission behaves **identically** to an Action Circle across follow/comment/react/tag/endorse/metric/stakeholder/stage/embedding — zero special-casing, and any future mission feature inherits the polymorphic plumbing for free.
- Direct mission-level facts become possible (a state-wide top-line metric, a celebrity endorsement of the whole Mission, a direct tag) **and** the detail page can still aggregate child-circle data for roll-up views — best of both.
- One ADR, one small migration, one `auth_can_see` branch.

### Negative

- A real freeze exception that sets a precedent. **Mitigation:** scoped strictly to `mission`-parity; any further new polymorphic value still needs its own ADR (the rule is unchanged).
- ~9 CHECK swaps + a function branch in one migration. **Mitigation:** each is a trivial superset swap; the `auth_can_see` branch gets a unit test.

### Neutral

- Missions now appear in polymorphic analytics and the moderation queue. Embedding existing missions is a **background re-embed job**, not a migration.

## Revisit / rollback

- **Revisit** if the freeze precedent is pressured by further requests — the standing rule (ADR per new polymorphic value) already gates that.
- **Rollback** = remove `'mission'` from the IN-lists after deleting/zeroing any accessory rows that reference a mission (data cleanup first; the constraint narrow is the last step).

## References

- Plan: [.claude/plans/p3.3-mission-projects-directory.md](../../.claude/plans/p3.3-mission-projects-directory.md)
- [db-v2/freeze-checklist.md](../db-v2/freeze-checklist.md) — the rule this ADR scopes an exception to.
- [db-v2/tables.md](../db-v2/tables.md) — Cluster 8 (`missions` ← `campaigns`); Cluster 5 accessories.
- [foundations/content-traits.md](../foundations/content-traits.md) — why missions use the dedicated-table header, not the atom header.

## Erratum — 12 Jun 2026

Decision B states "9 CHECKs widened" but migration `20260605000001_p3_3_missions_adr006.sql`
widened **8** CHECK constraints, not 9. The three candidates listed in the ADR context
(`reactions.entity_type`, `flags.entity_type`, `moderation_actions.entity_type`) carry
**no CHECK at all** — they accept free-text `entity_type` by design. The decision to add
CHECKs to these three tables has been deferred to a dedicated CHECK-cleanup session.
The count "9" in Decision B and the Consequences section should be read as "8".
