# ADR 013 — Circle Formats: one format, many localities (SevaMilan + SwaVikas)

> **Status:** Accepted · 20 Jun 2026
> **Decided by:** Ajay (founder)
> **Implements:** [.claude/plans/p3.11-formats-multi-locality.md](../../.claude/plans/p3.11-formats-multi-locality.md)
> **Touches:** [docs/units/sevamilan.md](../units/sevamilan.md) · [docs/units/swavikas.md](../units/swavikas.md) · v2 cluster 9 (Local Circles)
> **Freeze waiver:** yes — adds one table + additive columns during the v2 freeze (to 2027‑05).

## Context

SevaMilan (community meetups) and SwaVikas (self-development) should each present the **same format
run in many places** — like one movie screened in many theatres. A visitor picks a format (Reading
Circle, Movie Circle, Potluck / Meditation, Yoga, Jeevan Vidya) and sees its localized instances
**near→far**, filtered by State / District / Current Location.

The geo + instance machinery already exists: `local_circles` (a standing group in one locality),
`local_circle_meetups` (its dated sessions), `localities` (PostGIS `center` + `path[]` ancestry +
`resolve_locality()` RPCs). What is missing is the **format** layer that groups instances, and a
catalog to govern it.

## Decision

### D1 — Three-level model: Format → Chapter → Session

| Layer       | Analogy      | Table                                    |
| ----------- | ------------ | ---------------------------------------- |
| **Format**  | the movie    | `circle_formats` (**new**)               |
| **Chapter** | the theatre  | `local_circles` + new `format_id`        |
| **Session** | the showtime | `local_circle_meetups` (unchanged shape) |

A **Format** belongs to a `unit` (`sevamilan` | `swavikas`) and is editorially curated. A **Chapter**
is one standing `local_circle` of that format in one locality. A **Session** is a dated
`local_circle_meetups` row. Near→far sorts chapters by `localities.center <-> point(viewer)`.

### D2 — `circle_formats` is an admin-governed catalog

New table `circle_formats` (slug, unit, name, tagline, description_md, icon, help_slug, sort_order,
status `draft|active|archived`, pricing default). **Writes restricted to moderators/admins**
(`can_moderate()`); public reads only `status='active' AND deleted_at IS NULL`. Seeded editorially
(~6 SevaMilan + ~6 SwaVikas formats).

### D3 — SwaVikas reframes from LMS to practice-formats

The previously forward-declared SwaVikas LMS (`swavikas_tracks/courses/lessons/enrollments/
certificates`, cluster 11) was **0% shipped** (forward-declared only). SwaVikas is **reframed** to a
**practice-format directory** that reuses the same Format→Chapter→Session model as SevaMilan. The LMS
concept is **deferred, not deleted** — the `swavikas_track` / `swavikas_module` entity-type values stay
in the polymorphic enums (harmless, unused). If structured learning returns, it comes back as its own
ADR. `docs/units/swavikas.md` is rewritten accordingly.

### D4 — Pricing provision: free by default, paid later, non-custodial

Default is **free / ₹0** end-to-end. Nullable pricing columns ship now so **pay-what-you-wish** and
**offline** collection can switch on later **without a second freeze-waiver migration**:

- `circle_formats.pricing_model` default `'free'`; nullable `local_circles.pricing_model` and
  `local_circle_meetups.pricing_model` override it. Resolution: **session → chapter → format**.
- `local_circle_meetups`: `suggested_amount_paise` (PWYW hint), `fixed_amount_paise`, and
  `collection_mode` default `'none'` (→ `offline` → `online`).
- CHECKs: `pricing_model IN ('free','pwyw','fixed')`, `collection_mode IN ('none','online','offline')`.
- **Non-custody (CLAUDE.md rule 6) holds.** SevaPremi does **not** custody these contributions. PWYW /
  offline amounts are **recorded, not held** (via `donation_referrals` or a thin per-session ledger
  added in a later slice). `wallets` / `transactions` remain reserved for SevaPremi's own revenue.
  **Online collection (Razorpay) is deferred** to a money-slice gated on CA/GST review.

### D5 — Counts computed live; enum widening deferred

- **Counts** (`chapter_count`, `session_count`) are **not** denormalized onto `circle_formats`. They
  are computed live (indexed `local_circles.format_id`; "upcoming" session counts can't be kept
  correct by a trigger as time passes, and `member_count` precedent is app-maintained anyway).
  Revisit denormalization at 1k MAU if the format wall gets hot.
- **Polymorphic taggability** of formats is **deferred**: `'circle_format'` is **not** added to the
  `entity_tags` / `entity_categories` CHECK enums in this slice, because those SELECT policies route
  through `auth_can_see()`, which would need a new arm. Formats carry their own columns; add the
  entity-type + `auth_can_see` arm later only if formats need tags/categories/comments.

## Schema deltas (additive — covered by this freeze waiver)

```sql
CREATE TABLE circle_formats (
  id uuid PK, slug text UNIQUE, unit text CHECK (unit IN ('sevamilan','swavikas')),
  name text, tagline text, description_md text, icon text, help_slug text,
  sort_order int DEFAULT 0, status text DEFAULT 'active' CHECK (status IN ('draft','active','archived')),
  pricing_model text DEFAULT 'free' CHECK (pricing_model IN ('free','pwyw','fixed')),
  created_by uuid, created_at, updated_at, deleted_at
);
ALTER TABLE local_circles        ADD COLUMN format_id uuid REFERENCES circle_formats(id);
ALTER TABLE local_circles        ADD COLUMN pricing_model text;            -- null = inherit format
ALTER TABLE local_circle_meetups ADD COLUMN pricing_model text;            -- null = inherit chapter
ALTER TABLE local_circle_meetups ADD COLUMN suggested_amount_paise int;
ALTER TABLE local_circle_meetups ADD COLUMN fixed_amount_paise int;
ALTER TABLE local_circle_meetups ADD COLUMN collection_mode text DEFAULT 'none';
```

RLS on `circle_formats`: public SELECT (active+not-deleted) or `can_moderate()`; INSERT/UPDATE/DELETE
gated on `can_moderate()`. `GRANT SELECT TO anon, authenticated`; write grants to `authenticated`
(RLS narrows to moderators). No CHECK widened; no existing table dropped.

## Consequences

**Positive** — One model serves both units; near→far + geo reuse the live PostGIS stack; storefront/UX
is the only net-new build. Purely additive schema (one table + nullable columns); no teardown of the
unshipped LMS. Pricing can escalate free → PWYW → paid without re-migrating.

**Negative / risks**

- **Live counts** cost a COUNT per format card. Acceptable at pilot scale; denormalize behind a trigger
  later if hot (revisit at 1k MAU).
- **SwaVikas reframe** orphans the documented LMS roadmap. Mitigation: entity-types retained, decision
  reversible via a future ADR.
- **Pricing custody.** Only recording (non-custodial) ships now; the moment money moves online, the PA/
  nodal + CA gate from ADR 011/012 applies. Mitigation: `collection_mode='online'` stays inert until
  that slice.

## Open items

1. Unified `/admin/formats` vs per-unit admin surfaces (leaning unified with a `unit` filter).
2. Per-session contribution ledger shape when PWYW/offline turns on (`donation_referrals` reuse vs thin
   `session_contributions` table).
3. Whether SwaVikas practice chapters should ever carry the `local_circles.membership_fee_yearly`
   yearly-membership concept, or stay session-contribution only.
