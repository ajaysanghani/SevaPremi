# ADR 007 — Member-profile engagement: polymorphic widenings (`user_follows`, `comments`)

> **Status:** Accepted · 10 Jun 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 006](006-missions-first-class-entity.md) (same superset-widen precedent), [db-v2 freeze](../db-v2/freeze-checklist.md), C1 (`profiles`), C5 (`comments`, `reactions`), C6 (`categories`, `tags`) · **Implements:** [.claude/plans/p3.1-members-overhaul.md](../../.claude/plans/p3.1-members-overhaul.md)

## Context

The P3.1 members overhaul makes profiles self-managed and lets members curate the things they
care about, and lets signed-in visitors engage. Mapping each surface to the existing polymorphic
tables (verified against `20260605000001_p3_3_missions_adr006.sql`) shows most are already free —
but three need a value that the current CHECK constraints forbid, and DB v2 is **frozen**
(21 May 2026 → ~21 May 2027; the freeze-checklist forbids "a new enum value that requires editing
a CHECK constraint on an existing table").

Current allowed values:

- `user_follows.entity_type ∈ {locality, tag, action_circle, local_circle, profile, planning_region, stakeholder, mission}`
- `comments.commentable_type ∈ {content, action_circle, local_circle, event, sevashop_listing, swavikas_track, swavikas_module, yatra, webinar, mission}`
- `reactions.entity_type` — **free text, no CHECK**

So, already free (no schema change):

| Surface               | Mechanism                                                           |
| --------------------- | ------------------------------------------------------------------- |
| Locations I care for  | `user_follows(entity_type='locality')`                              |
| Follow a member       | `user_follows(entity_type='profile')`                               |
| #tags on a profile    | `entity_tags(entity_type='profile')` (free text)                    |
| Save / Share a member | `reactions(entity_type='profile', kind='save'/'share')` (free text) |

Blocked by a CHECK — this ADR's scope:

| Surface                                  | Needs                                                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Problem Categories a member follows      | `user_follows.entity_type += 'category'`                                                              |
| SwaVikas interest areas a member follows | `user_follows.entity_type += 'swavikas_track'` (and `'swavikas_module'` for symmetry with `comments`) |
| Visitor comments on a member profile     | `comments.commentable_type += 'profile'`                                                              |

## Decision — widen the two CHECK constraints to a superset

Add the missing values so the members feature engages through the same polymorphic tables as every
other entity. Exactly parallel to ADR 006's `mission` widen.

**Widen 1 — `user_follows.entity_type`** add `'category'`, `'swavikas_track'`, `'swavikas_module'`:

```
check (entity_type in (
  'locality', 'tag', 'action_circle', 'local_circle', 'profile',
  'planning_region', 'stakeholder', 'mission',
  'category', 'swavikas_track', 'swavikas_module'
))
```

**Widen 2 — `comments.commentable_type`** add `'profile'`:

```
check (commentable_type in (
  'content', 'action_circle', 'local_circle', 'event', 'sevashop_listing',
  'swavikas_track', 'swavikas_module', 'yatra', 'webinar', 'mission',
  'profile'
))
```

**Function arm:** `auth_can_see('profile', profile_id)` returns true for any **authenticated**
viewer when the profile exists (member profiles have no draft/deleted lifecycle; the Tier-0 anon
wall is enforced in the route, and comment visibility is signed-in-only by policy). This is a
function update, which the freeze permits, and it powers RLS reads for `comments` on profiles.

Both widens use `ALTER TABLE … DROP CONSTRAINT … ADD CONSTRAINT … NOT VALID` then
`VALIDATE CONSTRAINT` — a **superset** of the old list, so every existing row already satisfies it.
**No backfill, no column change, no data rewrite.** Ships as one migration (the ADR 007 widen),
with the `members_directory` view (a read-only, non-freeze concern) shipping separately in Slice 1.

## What this ADR does NOT authorise

- No new tables, no new columns.
- `reactions` / `entity_tags` need nothing — they are free text; Save/Share/#tags ride them as-is.
- The `members_directory` security-definer view (Slice 1) is a read-only view over already-public
  `profiles` columns — not a freeze concern, not part of this waiver.
- The widen is scoped **strictly** to the four values above (`category`, `swavikas_track`,
  `swavikas_module`, `profile`). It authorises no other polymorphic values.

## Freeze waiver

A deliberate, founder-blessed exception to the v2 freeze / CLAUDE.md Hard Rule 7, on the same
justification as ADR 006: the freeze exists to prevent **backfills and breakage**; widening an
IN-list to a superset is neither. The freeze-checklist and runbook get a pointer to this ADR when
the widen migration lands.

## Why not the alternatives

| Option                                                                              | Why rejected                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Route category/SwaVikas interest through `reactions` (free text) to dodge the widen | Splits "things I follow" across two tables (`user_follows` for localities/profiles, `reactions` for categories) — inconsistent, and `user_follows` is the purpose-built follow table with the follower-count triggers and indexes. `locality` is already a first-class `user_follows` value; `category`/`swavikas_track` belong beside it. |
| Route profile comments through a new `profile_comments` table                       | A new table is a bigger freeze violation than a superset widen, duplicates moderation/threading already in `comments`, and fragments the comment surface.                                                                                                                                                                                  |
| Defer all engagement until the freeze lifts (May 2027)                              | Blocks the entire members overhaul for ~11 months over a non-destructive IN-list edit.                                                                                                                                                                                                                                                     |

## Consequences

- Members can follow categories and SwaVikas tracks, and signed-in visitors can comment on
  profiles, all through the existing polymorphic engines and their RLS/trigger machinery.
- Each consuming slice (3b categories, 5 SwaVikas, 6b comments) ships its own RLS policy +
  negative test; this ADR only clears the CHECK values.
- Migration is non-destructive and reversible (drop the values back to the ADR 006 list — only
  possible once no rows use them).
