# Help system

> The architecture for in-app help, the public `/help` site, and
> feature requests. Required reading before adding any user-facing
> term, novel concept, or empty state.
>
> Version 0.1 · April 2026

---

## Why help is first-class

SevaPremi has a non-trivial vocabulary — Mission Circle, Solution
Template, Inspiration, Verify, Endorse, Authority Badge, Subproject,
Changeleader, Stakeholder Rep. None of these mean what users assume
on first read. **If the help layer is bolted on later, users churn
silently.**

Three guarantees:

1. Every novel term is one click from its definition (in-app drawer).
2. Every persona has a "start here" page on the public help site.
3. Every empty state coaches the user toward the next action.

---

## Three components

### 1. `<HelpAnchor>` — in-app drawer

Lives in `packages/ui`. The only sanctioned way to reference novel
terms in JSX (hard rule 12 in CLAUDE.md).

```tsx
<HelpAnchor slug="mission-circle">Mission Circle</HelpAnchor>
```

Renders the term inline with a small `?` icon next to it. Click /
keyboard-focus opens a side drawer with:

- Article title
- One-paragraph definition
- Optional 60-second video (slot)
- "Read more →" link to `/help/<slug>`
- "Related terms" — links to related `<HelpAnchor>` slugs

Drawer state is URL-addressable (`?help=mission-circle`) so help
links can be shared.

### 2. `help_articles` table

```
help_articles(
  slug text PRIMARY KEY,
  title text NOT NULL,
  locale text NOT NULL,
  body_md text NOT NULL,
  summary_md text NOT NULL,         -- shown in the drawer
  persona_tags text[] NOT NULL,     -- ['citizen', 'expert', ...]
  related_slugs text[] DEFAULT '{}',
  video_url text,
  published_at timestamptz,
  updated_by uuid REFERENCES profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (slug, locale)
)
```

- Editable by editorial through an admin route.
- Public read; editorial write.
- Indexed for FTS.
- Translated through the same `*_i18n` pattern as other UGC.

### 3. `/[locale]/help` — the public site

Routes:

```
/[locale]/help                          # landing
/[locale]/help/start/[persona]          # "For Citizens", "For Experts", etc.
/[locale]/help/glossary                 # all terms A–Z
/[locale]/help/[slug]                   # single article
/[locale]/help/journeys/[code]          # walk-through of a journey (B1, C1, etc.)
/[locale]/help/feature-requests         # public board
/[locale]/help/feature-requests/[id]    # single request + votes + comments
```

SEO-indexed. JSON-LD `Article` per article. hreflang per locale. In
the sitemap.

---

## Authoring rules

- A term gets a `<HelpAnchor>` the first time it appears in JSX.
- Adding a new novel term to the codebase without adding a help
  article fails CI (lint rule against `<HelpAnchor>` with no matching
  `help_articles` row).
- Help articles are written in Markdown with a small subset of
  components allowed (links, lists, callouts, embedded video). No raw
  HTML.
- `summary_md` ≤ 240 characters. Article body has no length cap but
  prefer scannable.
- Every article declares `persona_tags[]`. Articles with no persona
  tag are flagged for editorial.

---

## First-time experience

A signed-in user with no `personas[]` set is routed to
`/[locale]/welcome`:

1. **Persona picker** — multi-select chip grid of the 10 personas
   with one-line descriptions. User picks 1+.
2. **60-second tour** — the north-star flow as a 5-step illustrated
   carousel mapping each stage to a route.
3. **Locality picker** — "Where are you most active?" Maps to
   `profiles.primary_locality_id`.
4. **Done** — lands on the persona-shaped home (see
   [journeys.md](journeys.md)).

Skippable, but the persona picker is required (deferring it would
break the CTA Engine's persona-aware contract).

---

## Empty-state coaching

Every list and dashboard surface declares an empty-state component
that **teaches**, never just shows "No items yet."

Pattern:

```tsx
<EmptyState
  illustration="missions-empty"
  title="No missions yet in your locality"
  body={
    <>
      A <HelpAnchor slug="mission-circle">Mission Circle</HelpAnchor> forms when a Changeleader
      picks a verified Solution Blueprint and starts inviting stakeholders. Want to lead one
      yourself?
    </>
  }
  primaryCta={<Link href="/missions/new">Start a Mission</Link>}
  secondaryCta={<Link href="/help/start/changeleader">How do Mission Circles work?</Link>}
/>
```

Empty states without coaching copy fail PR review.

---

## Feature requests

Stored in:

```
feature_requests(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body_md text NOT NULL,
  locale text NOT NULL,
  requester_id uuid NOT NULL REFERENCES profiles(id),
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','triaged','planned','shipped','declined')),
  vote_count int NOT NULL DEFAULT 0,
  owner_user_id uuid REFERENCES profiles(id),
  category text,
  related_personas text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
)

feature_request_votes(
  request_id uuid REFERENCES feature_requests(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (request_id, user_id)
)

feature_request_comments(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES feature_requests(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id),
  body_md text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
)
```

- RLS: anyone can read; authenticated users can create requests, vote
  once, comment. Editorial can update status + assign owner.
- The help drawer footer shows: "Don't see what you need? **Request a
  feature** →".
- Surfaced from /help and from in-app empty states for unsupported
  flows.
- Linked to PostHog: when a request moves to `shipped`, requester +
  voters get a notification (in-app + optional email).

Why in-DB rather than Canny / Nolt: keeps identity, locality, persona
linkage, and lets us surface "Voters near you wanted this" — a
lightweight community signal.

---

## Translation strategy

Help content is treated as editorial UGC:

- Source language stored on `help_articles.locale`.
- Other locales sit alongside, distinguished by `(slug, locale)` PK.
- Pre-translate at publish via Bhashini for editorial content.
- Show the source-locale article with a "Translate" CTA if the user's
  locale isn't published yet.

---

## Implementation phasing

See `.claude/plans/p1.7-onboarding-and-help.md`. Summary:

- **P1.7.0** — `help_articles` table + RLS + `<HelpAnchor>` primitive
  - `/help` shell + glossary route. Seed with ~15 articles for the
    terms used in P1 / P1.5.
- **P1.7.1** — Persona picker + first-time tour + welcome route.
- **P1.7.2** — `/help/start/[persona]` pages + per-persona home shells.
- **P1.7.3** — Feature request board.
- **P1.7.4** — Empty-state component library + audit pass on existing
  empty states.

This phase slots between P1.5 (Stakeholders, in flight) and P2.0
(Reactions + Inspiration + Idea). It's small, but blocks every later
phase from shipping novel terms without help coverage.
