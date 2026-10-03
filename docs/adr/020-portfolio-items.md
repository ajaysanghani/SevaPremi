# ADR 020 — `portfolio_items` (Portfolio — new additive table)

> **Status:** Accepted · 10 Jul 2026
> **Decided by:** Ajay (founder)
> **Builds on:** [ADR 019](019-member-opportunities.md) (the sibling per-item profile section and its RLS/privacy idiom), [ADR 018](018-profile-facets-purpose-kind.md) (the purpose long-tail that correctly stayed jsonb — and its max-20-items array cap), [ADR 008](008-personalization-signals.md) (nothing abstract/self-declared feeds onboarding or personas)
> **Freeze waiver:** yes — one new additive table (freeze Class A) during the v2 freeze (to 2027-05).

## Context

Section 11 of the Purpose & Contribution Profile ("Portfolio") lets a member
show their work — projects, articles, videos, talks, research, awards,
certifications. Like Opportunities (ADR 019) and unlike the purpose long-tail
(ADR 018), a portfolio entry is an **item, not prose**: it needs per-item
CRUD and per-item visibility. Unlike Opportunities, a member legitimately has
**many items of the same kind** (three projects, two talks), so the
one-row-per-kind PK idiom does not fit — rows need their own identity and the
per-member row count needs a bound.

The plan (Decision 3) already rejected the tempting reuse: `content.type` is
a closed CHECK on the busiest, most freeze-sensitive table, and portfolio
entries are self-curated evidence, not discussion surfaces — no comments,
reactions, or endorsements wanted.

## Decision

Create one new additive table:

| Column                      | Type          | Constraint                                                                                      |
| --------------------------- | ------------- | ----------------------------------------------------------------------------------------------- |
| `id`                        | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                                                         |
| `profile_id`                | `uuid`        | `NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`                                            |
| `kind`                      | `text`        | `CHECK IN ('project','article','video','talk','research','award','certification')`              |
| `title`                     | `text`        | `NOT NULL`, `CHECK (char_length(btrim(title)) >= 1 AND char_length(title) <= 120)`              |
| `description`               | `text`        | nullable; when present `CHECK (char_length(btrim(description)) >= 1 AND char_length(…) <= 500)` |
| `url`                       | `text`        | nullable; when present `CHECK (url ~ '^https?://' AND char_length(url) <= 500)`                 |
| `happened_on`               | `date`        | nullable — when the work happened / was awarded; drives newest-first ordering                   |
| `visibility`                | `text`        | `NOT NULL DEFAULT 'private'`, `CHECK IN ('public','private')`                                   |
| `created_at` / `updated_at` | `timestamptz` | defaults + shared `set_updated_at()` trigger                                                    |

**Own `id` PK, not `(profile_id, kind)`** — many items per kind is the point
of a portfolio. The composite-PK idiom of ADR 015/019 exists to prevent
duplicate chips per member; here duplicates per kind are the feature.

**20-item cap per member**, enforced by a `BEFORE INSERT` trigger
(`enforce_portfolio_items_cap`, invoker rights — INSERT is owner-only and the
owner's SELECT policy sees all their rows, so the count is complete). This is
the same bound ADR 018 applies to purpose-facet arrays: an anti-abuse
backstop, not an invariant (a concurrent-insert race may overshoot by a row).
The UI hides "Add" at the cap; the trigger catches everything else.

**No `status` lifecycle.** Portfolio items are evidence, not asks — there is
no "fulfilled". Withdrawal is DELETE; pausing is `visibility = 'private'`.

**`visibility`** defaults to **`private`** — privacy-first, mirroring ADR 019
and `profile_facets.status = 'draft'`. A member who saves without touching
the visibility switch publishes nothing.

**RLS** (enabled in the same migration):

- `SELECT`: `visibility = 'public' OR profile_id = auth.uid() OR can_moderate()`
- `INSERT`: `profile_id = auth.uid()` **only** — portfolios are self-curated;
  no editorial create-on-behalf.
- `UPDATE` / `DELETE`: `profile_id = auth.uid() OR can_moderate()` —
  moderation must be able to unlist or remove an abusive item.
  - **Hardened 10 Jul 2026** (`20260710000002_p4_profile_items_update_guard`):
    a shared `BEFORE UPDATE` guard pins `profile_id` (no re-parenting — which
    also closes the UPDATE path around the 20-item INSERT cap) and keeps
    publishing owner-only — a non-owner cannot flip `visibility`
    private → public. Unlisting — the mandate above — stays open.
- Grants per the v2 rule: `SELECT` to `anon, authenticated`;
  `INSERT, UPDATE, DELETE` to `authenticated`.

**Display only, no discovery surface.** Items render on `/u/[username]`
(owner editor card + visitor list). There is deliberately no `/members?`
filter, directory, or search indexing — a portfolio supports a member's
story; it is not a marketplace listing. The per-profile index
`(profile_id, happened_on DESC NULLS LAST, created_at DESC)` serves the only
query that exists.

**PII (Hard Rule 10).** No HR10 column ships here. `title`/`description` are
member-authored free text with the same exposure class as `bio`; the Zod
schema (`packages/validators/src/portfolio-item.ts`) is `.strict()` and
bounds every field. `url` is a member-authored external link — the visitor
render carries `rel="nofollow ugc"` so portfolios cannot become a link farm
(SEO hard rule).

**Personas (ADR 008).** Portfolio items never feed persona derivation and
never appear in onboarding — the section is strictly opt-in from the member's
own profile page.

## What this ADR does NOT authorise

- **No media/attachment column.** The plan's working shape listed `media`;
  it is deliberately deferred — image/file evidence needs a storage-bucket
  design (upload path, moderation queue, `next/image` domains) that is its
  own slice. Adding a storage-backed column later is a small additive widen
  under a follow-up mini-ADR. Tracked in `docs/pending-decisions.md`.
- No other `kind` / `visibility` values — each future value is its own
  (small) superset-widen ADR.
- No comments, reactions, endorsements, or any `content`-table integration.
- No discovery/directory surface and no FTS/pgvector indexing.
- No editorial INSERT-on-behalf.
- No cap increase without revisiting the trigger + UX together.

## Why not the alternatives

| Option                                   | Why rejected                                                                                                                      |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Widen `content.type` += `portfolio_item` | The busiest, most freeze-sensitive table; would drag in comments/reactions/endorsements machinery the feature explicitly rejects. |
| Fold into the `purpose` facet `data`     | No per-item addressing, no per-item visibility, unbounded jsonb growth — the same reasons Slice G split out (ADR 019).            |
| Reuse `(profile_id, kind)` PK à la 019   | Caps a member at one project, one article, one talk — wrong for a portfolio.                                                      |
| Defer to freeze lift (2027-05)           | Blocks the profile's only show-your-work section for ~10 months over one additive table.                                          |

## Rollback

Drop the table and the `enforce_portfolio_items_cap` trigger function. Purely
additive — no other table references it, no enum value elsewhere knows about
it.
