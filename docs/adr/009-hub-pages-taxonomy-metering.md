# ADR 009 — Hub pages: taxonomy activation, member-add, metering config (scoped freeze waiver)

> **Status:** Accepted · 11 Jun 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 006](006-missions-first-class-entity.md) + [ADR 007](007-member-profile-polymorphic-widenings.md) (same superset/forward-create precedent), [content-traits](../foundations/content-traits.md), [search](../foundations/search.md), [db-v2 freeze](../db-v2/freeze-checklist.md) · **Implements:** [.claude/plans/p3.3-standard-hub-pages.md](../../.claude/plans/p3.3-standard-hub-pages.md) §7 (Phase 1)

## Context

The Standard Hub Pages plan converges Locality / Category / Tag hubs on one template, lets
members add taxonomy with no pre-approval, and adds a super-admin-configurable page-metering
nudge. **Phase 1 ships every database change the plan needs; phases 2–8 ship zero migrations.**
That makes this the one DB PR for the whole effort, so the freeze waiver and the full object
set are decided here, once.

DB v2 is **frozen** (21 May 2026 → ~21 May 2027). The freeze-checklist forbids "a new enum value
that requires editing a CHECK constraint on an existing table" and, more broadly, exists to
prevent **backfills and breakage**. Every change below is either a forward-declared accessory
table the content-traits contract already names (`entity_categories`), an additive column with a
safe default, an additive INSERT policy, a generated FTS column, a read-only view, or a new
config table. **None backfills or rewrites data; none narrows an existing constraint.**

## Decision — activate the forward-declared accessories and config the plan needs

### D1 — `entity_categories` (forward-declared accessory; rule-7 `[fwd]` create)

The content-traits contract (§4) names `entity_categories(entity_type, entity_id, category_id)` as
the polymorphic sibling of `entity_tags` — "additional cross-unit categories beyond primary." It
was forward-declared, never created. Create it now: `(entity_type, entity_id, category_id,
added_by, created_at)`, PK on the triple, indexes both directions, RLS that mirrors `entity_tags`
exactly (`auth_can_see(entity_type, entity_id)` read gate; author-or-`can_moderate` write). This
gives circles / events / orgs / missions a category membership **without widening any unit table**.

**`entity_type` domain — reconciliation note (reviewer: read this).** The plan says "CHECK against
the content-traits canonical enum." The _idealised_ enum in the doc (§4: `problem … organization,
kendra, mentor_profile`) diverges from what the live database actually stores as polymorphic
discriminators — e.g. orgs are `'stakeholder'` not `'organization'`, and the folded content store
is `'content'` not `'problem'`/`'idea'`. `entity_categories` must join the same rows `entity_tags`
already references, so its CHECK is set to the **live `entity_tags` CHECK list** (the de-facto
canonical polymorphic domain, post-casing-fix + ADR 006's `mission`):
`content, action_circle, local_circle, event, stakeholder, profile, sevashop_listing,
swavikas_track, swavikas_module, yatra, webinar, kendra, compass_corpus_item, micro_grant,
mission`. This is the join-correct choice and keeps categorisation symmetric with tagging.

### D2 — member-added taxonomy (no pre-approval, editor review-after)

Members propose tags / categories / localities that go **live immediately**; editors review after.
Mechanism: add `created_by uuid` + `source text NOT NULL DEFAULT 'editorial' CHECK IN
('editorial','member')` to `categories`, `localities`, and `tags` (tags already had `approved_by`;
it lacked both `created_by` and `source`). Additive columns with a safe default — every existing
row is `'editorial'`. The `/admin/taxonomy` editor queue (Phase 5) filters on `source='member'`.

Additive **INSERT policies for `authenticated`** (the existing editorial/moderator policies stay,
OR-ed alongside — moderators keep their wider rights):

- **categories** — member may insert a **sub-category only**: `created_by = auth.uid() AND
source='member' AND parent_id IS NOT NULL` (no member top-levels).
- **localities** — member may insert an **emergent leaf site**: `created_by = auth.uid() AND
source='member' AND parent_id IS NOT NULL AND is_emergent_site = true AND layer IN
('neighbourhood','locality','area_cluster')`. Reuses the existing `is_emergent_site` flag; the
  layer floor stops members minting states/countries.
- **tags** — the old permissive `tags_insert` (`auth.uid() IS NOT NULL`, any status) is **replaced**
  (`DROP POLICY IF EXISTS` — metadata-only, non-destructive) by two: a **member** policy
  (`created_by = auth.uid() AND source='member' AND status='approved'` — live immediately, the
  editor queue filters `source='member'`) and a **moderator** policy (`can_moderate()`, any values).

Per-user rate-limit (3 adds/day) is enforced in the Phase-5 **server action**, not the DB policy.

### D3 — `profile_interests_named` view

`profile_interests` (display-safe follow rows) joined to labels — `localities.name`,
`categories.label`, `tags.canonical_tag` — so the profile page resolves interest names in **one
query** instead of the current 4-`.in()` N+1 (review finding S2). Inherits the privacy gate baked
into `profile_interests` (definer view; private profiles expose nothing to non-owners).

### D4 — `entity_follow_counts` view

Aggregate-only `(entity_type, entity_id, follower_count)` over `user_follows`. `user_follows`
SELECT is owner-only; a **definer** view (plain view, owner = `postgres`, **not**
`security_invoker`) exposes _counts only_ — **never follower identity** — powering "N followers" on
hub headers. Same pattern `profile_interests` already uses.

### D5 — hub stats views

`hub_locality_stats` / `hub_category_stats` / `hub_tag_stats`: one row per hub entity with
per-section counts (members / problems / circles / missions / events / orgs / local-circles as
applicable), so a hub header is **one query, not 6+ `COUNT(*)`s**. Counts use the existing filtered
indexes + each section's public-visibility filter so the header matches what a visitor actually
sees. Plus `persona_counts` (`unnest(profiles.personas) GROUP BY`) replacing the 5 000-row JS loop
on `/admin/members` (review finding S3).

### D6 — FTS columns where missing

`search_tsv` (`GENERATED ALWAYS … STORED`, `'simple'` config per [search.md](../foundations/search.md)

- content-traits §1) + a GIN index on `missions`, `action_circles`, `events`, `stakeholders`,
  `tags` (`canonical_tag` + `aliases`), `localities` (`name` + `aliases`), `categories` (`label`).
  **`content` already has it — verified, not duplicated.** Generated columns: no backfill statement,
  no data rewrite. (Mirrors the repo convention — generated tsvector columns are DB-managed and not
  mirrored into Drizzle, matching `content`.)

### D7 — supporting indexes

`profiles(primary_locality_id)` (members-by-locality), `stakeholder_branches(locality_id)`, and
`stakeholders(locality_id)` (orgs-by-locality section + stat). **Verified** `entity_tags` CHECK
already includes `local_circle` (added at cluster-6 create) — **no change needed**.

### D8 — `app_settings`

`(key text PK, value jsonb NOT NULL, updated_by uuid, updated_at timestamptz)` — distinct from the
existing `system_config` (which is `value text`); metering config is structured JSON read by
middleware. RLS: **SELECT for `anon` + `authenticated` only where `key LIKE 'public.%'`** (so
middleware reads the meter config with no privileged role); **writes `super_admin` only** (existing
`is_super_admin()` helper). Ships an **idempotent seed of the `public.meter.*` launch defaults**
(plan §5.1) with **`public.meter.enabled = false`** (kill-switch ships off). The seed is embedded in
the migration as `INSERT … ON CONFLICT (key) DO NOTHING` — the same in-migration idempotent-seed
pattern as `persona_definitions` (`20260525000001`), so it lands on Test (auto) and Live (migration
push) with no separate seed-runner step and no risk of re-running the full default seed bundle.

### D9 — grants + tests (every object)

Per the v2-grants lesson, **every new table/view gets `GRANT SELECT TO anon, authenticated`**
(+ `INSERT`/`DELETE` to `authenticated` where a write policy exists); `categories`/`tags` get an
explicit `GRANT INSERT TO authenticated` (no blanket default-privileges grant exists in this repo,
so member INSERT would otherwise fail at the grant layer regardless of RLS). Every new policy gets
a **negative RLS test** — `supabase/tests/hub_groundwork_test.sql` (pgTAP) +
`packages/db/src/__tests__/v2/hub-groundwork.test.ts` (TS, `skipIf(!DATABASE_URL)`).

## Freeze waiver

A deliberate, founder-blessed exception to the v2 freeze / CLAUDE.md Hard Rule 7 — same
justification as ADR 006/007: the freeze prevents **backfills and breakage**, and nothing here does
either. Scoped **strictly** to the D1–D9 objects above. It authorises **no** new polymorphic CHECK
value on an existing table (D1's CHECK is on a _new_ table; it adds none to `entity_tags`,
`user_follows`, `comments`, etc.) and **no** schema beyond this list — any further change still needs
its own ADR. The freeze-checklist + runbook get a pointer to this ADR when the migration set lands.

## Why not the alternatives

| Option                                                                                      | Why rejected                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Widen each unit table with a `category_id[]` / extra columns instead of `entity_categories` | Edits many frozen tables; `entity_categories` is the contract's purpose-built accessory and was already forward-declared.                                                                                                                      |
| Member taxonomy via a separate `*_suggestions` table + promote-on-approve                   | "Live immediately" is the product decision (11 Jun); a parallel table fragments the taxonomy and forces a promotion job. `source`/`created_by` on the real table + an editor queue is simpler and matches the tag `replaces_with` merge valve. |
| Reuse `system_config` (text) for meter config                                               | Meter config is structured (per-tier/per-class limits); `value jsonb` + a `public.%` SELECT gate is what middleware needs. `system_config` stays for scalar ops config.                                                                        |
| Count hub sections with 6+ live `COUNT(*)`s per header                                      | Misses the LCP budget under ISR; the stats views collapse it to one indexed read.                                                                                                                                                              |
| Defer until the freeze lifts (May 2027)                                                     | Blocks the entire hub + metering effort ~11 months over additive, non-destructive changes.                                                                                                                                                     |

## Consequences

- One DB PR unblocks Phases 2–8 (which ship zero migrations).
- `entity_categories` is empty at create — category sections on circles/events/orgs read 0 until
  Phase 5 add-flows populate it; problems/missions categorise via their existing `category_id`.
- Stats/follow-count views are definer and aggregate-only; they expose no identity and respect each
  section's public-visibility filter. Re-embedding/back-counting is not required (counts are live).
- Rollback = drop the new tables/views/columns/policies/indexes (additive, so reversible) after any
  dependent app code is removed; the meter seed rows are inert while `public.meter.enabled=false`.

## References

- Plan: [.claude/plans/p3.3-standard-hub-pages.md](../../.claude/plans/p3.3-standard-hub-pages.md) §7
- [foundations/content-traits.md](../foundations/content-traits.md) — `entity_categories` contract + `entity_type` domain + `search_tsv` definition
- [foundations/search.md](../foundations/search.md) — FTS (`'simple'` config) groundwork
- [db-v2/freeze-checklist.md](../db-v2/freeze-checklist.md) — the rule this ADR scopes an exception to
- [ADR 006](006-missions-first-class-entity.md) · [ADR 007](007-member-profile-polymorphic-widenings.md) — precedent for scoped freeze waivers
