# ADR 019 — `member_opportunities` (Opportunities sought — new additive table)

> **Status:** Accepted · 07 Jul 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 015](015-solution-marketplace-freeze-waiver.md) (the `profile_facets` envelope — and its limits), [ADR 018](018-profile-facets-purpose-kind.md) (the sibling purpose sections that correctly stayed jsonb), [ADR 008](008-personalization-signals.md) (nothing abstract/self-declared feeds onboarding or personas)
> **Freeze waiver:** yes — one new additive table (freeze Class A) during the v2 freeze (to 2027-05).

## Context

Section 10 of the Purpose & Contribution Profile ("Opportunities") lets a
member declare what they are looking for — a co-founder, a mentor, funding,
volunteering. Unlike the eight purpose long-tail sections (ADR 018), an
opportunity is an **item, not prose**: it needs per-item CRUD (add, edit,
mark fulfilled, delete — each ask independently), per-item visibility, and a
**discovery surface** (`/members?seeking=`) that filters members by ask kind.
A jsonb sub-object inside the single `purpose` facet row supports none of
that well — no row addressing, no per-item RLS, nothing to index.

**`sevaleader_availability` verified unshipped (07 Jul 2026).** The plan
required settling whether that table exists before designing around it.
`grep -r sevaleader_availability supabase/migrations packages/db/src` finds
it only in db-v2 design docs (`docs/db-v2/tables.md` marks it `NEW [fwd]`,
i.e. create-on-ship) and one comment in
`packages/db/src/schema/v2/c12-sevaleader.ts` ("on-ship [fwd]"). No
migration, no Drizzle definition, no live table — there is nothing to
generalise and nothing to collide with. If it ships later it remains a
**separate, supply-side** concern (a SevaLeader's availability/rate for
being matched into work); `member_opportunities` is the **demand side** (a
member's own asks).

## Decision

Create one new additive table:

| Column                      | Type          | Constraint                                                                                     |
| --------------------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `profile_id`                | `uuid`        | `NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`                                           |
| `seeking_kind`              | `text`        | `CHECK IN ('co_founder','mentor','volunteer','intern','employment','funding','collaborator')`  |
| `description`               | `text`        | `NOT NULL`, `CHECK (char_length(btrim(description)) >= 1 AND char_length(description) <= 500)` |
| `status`                    | `text`        | `NOT NULL DEFAULT 'active'`, `CHECK IN ('active','fulfilled')`                                 |
| `visibility`                | `text`        | `NOT NULL DEFAULT 'private'`, `CHECK IN ('public','private')`                                  |
| `created_at` / `updated_at` | `timestamptz` | defaults + shared `set_updated_at()` trigger                                                   |

**PK `(profile_id, seeking_kind)`** — one item per kind per member (max 7
rows). Items are addressed by kind; "per-item CRUD" operates on kind-rows.
This mirrors the `(profile_id, facet_kind)` idiom from ADR 015 and keeps the
directory free of duplicate chips per member.

**Semantics.** `seeking_kind` names **what the member is looking for**; the
`description` carries the specifics. Display labels: Co-founder / Mentor /
Volunteering / Internship / Employment / Funding / Collaborators.

**`status`** is the lifecycle: `active` (looking — the only publicly
readable state) and `fulfilled` (found — kept as the member's own record and
future impact-story feedstock, no longer publicly visible). There is no
`closed`: withdrawal is DELETE, pausing is `visibility = 'private'`. Adding
a value later is a superset CHECK widen per the ADR 017/018 precedent.

**`visibility`** defaults to **`private`** — privacy-first, mirroring
`profile_facets.status = 'draft'`. A member who saves without touching the
visibility switch publishes nothing.

**RLS** (enabled in the same migration):

- `SELECT`: `(visibility = 'public' AND status = 'active') OR profile_id = auth.uid() OR can_moderate()`
- `INSERT`: `profile_id = auth.uid()` **only** — asks are self-declared;
  there is deliberately no editorial create-on-behalf (unlike
  `profile_facets`, where staff curate showcases).
- `UPDATE` / `DELETE`: `profile_id = auth.uid() OR can_moderate()` —
  moderation must be able to unlist or remove an abusive ask.
  - **Hardened 10 Jul 2026** (`20260710000002_p4_profile_items_update_guard`):
    a shared `BEFORE UPDATE` guard pins `profile_id` (no re-parenting, by
    anyone) and keeps publishing owner-only — a non-owner cannot move a row
    onto the public surface (`visibility` flip, or `status` → `'active'`
    republish of a public-visibility row). Unlisting — the mandate above —
    stays open.
- Grants per the v2 rule: `SELECT` to `anon, authenticated`;
  `INSERT, UPDATE, DELETE` to `authenticated`.

**Discovery** is a filter on the existing `/members` directory
(`?seeking=<kind>`), intersected with `members_directory` (so
`privacy_searchable = false` members never surface, even with a public
ask). A partial index
`(seeking_kind, created_at DESC) WHERE visibility = 'public' AND status = 'active'`
serves it. No new route.

**PII (Hard Rule 10).** No HR10 column ships here. `description` is
member-authored free text with the same exposure class as `bio`/`headline`;
the Zod schema (`packages/validators/src/member-opportunity.ts`) is
`.strict()` and bounds it to 500 chars.

**Personas (ADR 008).** Opportunities never feed persona derivation and
never appear in onboarding — the section is strictly opt-in from the
member's own profile page.

## What this ADR does NOT authorise

- No other `seeking_kind` / `status` / `visibility` values — each future
  value is its own (small) superset-widen ADR.
- No matching-engine writes, notifications, or introductions triggered by
  an ask — display + directory filter only.
- No editorial INSERT-on-behalf.
- Nothing about Portfolio (section 11) — that is Slice H with its own ADR.
- No claim over `sevaleader_availability` — if that ships later it must not
  be folded into or replaced by this table without a new ADR.

## Why not the alternatives

| Option                                     | Why rejected                                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Generalise `sevaleader_availability`       | The table does not exist (docs-only, verified above), and its design intent is supply-side leader availability — a different axis entirely. |
| Fold into the `purpose` facet `data` jsonb | No per-item addressing, no per-item RLS/visibility, nothing to index for `/members?seeking=` — exactly why the plan split Slice G out.      |
| One `profile_facets` kind per seeking kind | Explodes the facet kind list with envelope columns (headline, tags, featured…) that make no sense for a one-line ask.                       |
| Widen `content.type`                       | The busiest, most freeze-sensitive table; asks are not content (no comments/reactions/endorsements wanted).                                 |
| Defer to freeze lift (2027-05)             | Blocks the profile's most matching-relevant section for ~10 months over one additive table.                                                 |

## Rollback

Drop the table. It is purely additive — no other table references it, no
enum value elsewhere knows about it.
