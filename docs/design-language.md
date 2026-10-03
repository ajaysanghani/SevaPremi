# SevaPremi Design Language

> **Status:** v1 — 12 Jun 2026 IST. Authored from the P3.7 UX north-star audit
> (screenshots of `/`, `/problems/[slug]`, `/tags/[slug]`, `/u/[username]` at
> 360px and 1280px, 12 Jun 2026). Companion spec:
> [`.claude/plans/p3.7-ux-northstar.md`](../.claude/plans/p3.7-ux-northstar.md).
>
> **This document is a gate.** Every new or redesigned page is checked against
> §11 before merge. Every rule here is checkable by looking at a screen —
> if a rule can't be verified visually, it doesn't belong in this doc.

**Builds on P3.6** (semantic tokens in `apps/web/app/globals.css` +
`tailwind.config.ts`, primitives in `packages/ui`). It re-values and extends
that system; it does not replace it. Proposed token _changes_ are isolated in
§10 and ship as Slice 0 of the north-star plan — everything else uses tokens
that exist today.

---

## 1. What "world class" means for SevaPremi

SevaPremi asks people to trust strangers with their neighbourhood's problems.
The design language therefore optimises, in order:

1. **Trust** — the page looks like a civic institution, not a startup landing
   page. Real places, real people, real numbers. Restraint reads as honesty.
2. **Legibility** — a 55-year-old RWA secretary on a ₹8,000 Android in Patdi
   Block can read every label without glasses. Slickness never costs glance
   value.
3. **Action clarity** — every screen has exactly one obvious next step per
   viewer persona. The CTA Engine decides _which_; this language decides _how
   it looks_.

Slickness, novelty, and visual variety are explicitly _not_ goals. When craft
and clarity conflict, clarity wins.

### Reference products (researched 12 Jun 2026)

Five candidates were evaluated: Airbnb, Linear, Zerodha, Nextdoor, Change.org.
Three chosen:

- **Zerodha (Kite / Varsity)** — the India-context proof that **trust is built
  by restraint**. Kite's praise is for what it leaves out: one accent colour,
  numbers as first-class UI, zero decorative elements, speed as a feature.
  Varsity shows education _is_ a trust surface — which maps directly to our
  coaching empty states and help articles. We steal: the one-accent discipline,
  number-forward cards, and the conviction that boring-but-instant beats
  beautiful-but-loading on Indian networks.
- **Linear** — the typographic discipline benchmark. Hierarchy comes from a
  _two-weight_ type system and chrome that recedes, not from boxes, tints, and
  size jumps; the accent colour is rationed to one filled action per screen.
  We steal: the weight-pair rule (§3), the one-primary-per-view rule (§5), and
  hierarchy-by-receding (muted metadata, quiet borders) instead of
  hierarchy-by-decoration.
- **Airbnb** — warm trust at marketplace scale. Its card is a contract: one
  real photo, three facts, one trust signal, one price/action — repeated
  identically across millions of listings; its 2025 system keeps three product
  pillars visually distinct yet on one grammar. We steal: the unit-card
  contract (§6.1), trust signals adjacent to the action (badge next to CTA,
  not in a far corner), and one grammar across our 8 units with per-unit
  accent _rationing_ rather than per-section colour rotation.

Runners-up, kept for domain patterns only: **Nextdoor** (the 2025 relaunch's
locality-first triad — alerts / news / ask — validates our "near you" page
anatomy, but its visual craft is not the bar) and **Change.org** (single
dominant CTA + visible momentum/progress psychology on petition pages — we
steal the _pattern_ for problem/mission pages, not the dated pixels).

---

## 2. Design principles

Seven principles. Each has a falsifiable "we do X, not Y".

### P1 — Ink first, colour second

Text is `ink` on `surface`. Colour is a _signal_, never a skin.
**We do:** a page that is 90% ink/ink-muted/white with one teal action and one
or two meaning-bearing chips. **Not:** four brand colours in one headline,
section-by-section accent rotation, mint/khadi/white candy striping (today's
homepage does all three).

### P2 — One primary action per view

Every view (page, or modal) has exactly one `solid` + `tone="primary"` element
visible at a time. Everything else is `outline`, `ghost`, or `link`.
**We do:** hero with one solid teal CTA and one text link. **Not:** today's
hero — three equal outline pills in three different colours — or today's
"See all" pills, where a tertiary navigation link gets the strongest fill on
the page in a per-section colour.

### P3 — Real data is the decoration

Cards and pages are decorated by their own facts: counts, localities, dates,
faces, photos. If a surface needs a pastel gradient or an abstract icon to
avoid looking empty, the surface is not ready.
**We do:** problem card with locality, severity, follower count, age.
**Not:** today's 60%-of-card mint gradient with a centred sprout line-icon
(the single strongest "generic AI-built" tell in the audit).

### P4 — The display face marks destinations, not furniture

Fraunces (`font-display`) appears on exactly two levels: the page H1 and
section H2s. Everything else — cards, labels, buttons, footer — is Inter.
**We do:** `/problems/[slug]` H1 in Fraunces (it's the page's identity).
**Not:** today's split personality — Fraunces on homepage marketing sections
and the _footer paragraph heading_, while the actual product H1s (problem
title, member name, "Members · SevaPremi") fall back to bold Inter.

### P5 — Empty states coach, never announce

A zero state names the viewer's persona-shaped next step and links it. The
word "yet" is doing work; "0" and "No X" alone are banned.
**We do:** "No Action Circle has adopted this problem yet — be the SevaLeader
who starts one. [Start a Circle]". **Not:** today's "No stakeholders linked
yet." / "No ideas yet." / a tag hub that says "0 posts tagged" twice above the
fold and defaults to its emptiest tab while 15 items hide in "Pan-India".

### P6 — Mobile is the artwork, desktop is the enlargement

Designed at 360px first; desktop gets the same anatomy with more columns,
never more ornament. Fixed chrome (header + bottom bar + at most one action
bar) ≤ 25% of a 740px viewport.
**We do:** one sticky bottom action bar owned by the page (rule: §6.5).
**Not:** today's three stacked fixed layers on a problem page (tab bar +
sign-in nudge + feature-request link) burying content on a 360px screen.

### P7 — Every surface speaks one dialect

One card shell, one section-header pattern per context, one token vocabulary.
A new variant requires deleting the pattern it replaces.
**We do:** extend `EntityMiniCard` / `Card` / `SectionHeader`. **Not:** today's
three card dialects (pastel `HomeCarouselCard`, legacy-token emerald
`EntityMiniCard`, new `Card`), two greens (emerald vs brand teal), and two
token vocabularies (`--ink` vs `--muted-foreground`) on the same screen.

---

## 3. Typography

Faces stay as-is: **Inter** (`font-sans`) for everything, **Fraunces**
(`font-display`) for H1/H2 only (P4).

### 3.1 The scale (six steps, no others)

Expressed in Tailwind utilities available today. §10 proposes naming them as
`fontSize` tokens so pages stop hand-rolling combinations.

| Role      | Mobile             | ≥ sm              | Weight    | Face     | Use                                     |
| --------- | ------------------ | ----------------- | --------- | -------- | --------------------------------------- |
| `display` | `text-4xl` (36px)  | `text-5xl` (48px) | 700       | Fraunces | Homepage hero only                      |
| `title`   | `text-2xl` (24px)  | `text-3xl` (30px) | 700       | Fraunces | Page H1 (detail + hub pages)            |
| `heading` | `text-xl` (20px)   | `text-2xl` (24px) | 700       | Fraunces | Section H2 (`SectionHeader`)            |
| `subhead` | `text-base` (16px) | `text-base`       | 600       | Inter    | Card titles, sub-section H3, tab labels |
| `body`    | `text-base` (16px) | `text-base`       | 400       | Inter    | Paragraphs, descriptions                |
| `meta`    | `text-sm` (14px)   | `text-sm`         | 400 / 500 | Inter    | Metadata rows, captions, helper text    |

**Hard floors (checkable on screen):**

- **No text below 12px, ever.** Chips move from `text-[10px]` to 12px (§10).
- **Uppercase + tracking is reserved for chips and field labels** — never for
  kickers, section labels, or headings. Today's 12px/2.6px-tracked terracotta
  kicker and the profile page's 12px uppercase section headers are both
  banned (the profile labels become `subhead`).
- **Two weights per surface.** A card uses 600 (title) + 400 (everything
  else). A page adds 700 only via its Fraunces headings. Weight 900
  (`font-black`, today's hero) is retired — Fraunces at 700 already has the
  character; 900 shouts.
- Body line-height: `leading-relaxed` for paragraphs; headings
  `tracking-tight` and never tighter than `leading-snug` (today's hero is
  0.92 — too tight once multi-line).

### 3.2 Heading semantics

`h1` = `title` (one per page). `h2` = `heading` via `SectionHeader` (homepage,
detail pages) or `HubSectionHeader` (dense hub lists). `h3` = `subhead`. An
`h2` smaller than 16px is a defect — today they range from 12px (profile) to
30px with no rule.

---

## 4. Spacing, radius, elevation

### 4.1 Rhythm

Base unit 4px; allowed gaps are the Tailwind steps `1 2 3 4 6 8 10 12 16`
(4–64px). Within that:

- **Section padding:** `py-10` mobile / `sm:py-12` desktop for every homepage
  band; detail pages use `space-y-10` between sections. (Today's uniform
  `py-8` isn't wrong, it's _flat_ — combined with tint stripes it reads as
  banding. With stripes gone (§5.3), the rhythm comes from spacing alone.)
- **Card internals:** `p-4` compact (rails, mini-cards), `p-5` standard.
  Never `p-6`+ on mobile — padding is not content.
- **Page gutters:** `px-4 sm:px-6 lg:px-8` (already standard — keep).
- **Section header → content:** `mb-4` (HubSectionHeader) or `mb-5`
  (SectionHeader). Header-to-content distance must be visibly smaller than
  section-to-section distance (proximity = grouping).

### 4.2 Radius (three values only)

| Token          | Value | Use                                  |
| -------------- | ----- | ------------------------------------ |
| `rounded-full` | pill  | Buttons, chips, avatars              |
| `rounded-2xl`  | 16px  | Cards (`Card`), media, modals        |
| `rounded-lg`   | 8px   | Inputs, inline thumbnails, date tile |

`rounded-xl` (12px, today's `EntityMiniCard`) folds into `rounded-2xl` when
that card migrates onto `Card`. Mixed radii on one screen is a defect.

### 4.3 Elevation (two levels + flat)

- **Flat** — most of the page. Borders are `ring-1 ring-black/5` or
  `border-[rgb(var(--border))]`; never both shadow _and_ strong border.
- **Raised** — `Card`: `shadow-sm ring-1 ring-black/5` (exists today — keep).
- **Hover/active** — `shadow-md` + `-translate-y-1` only on `interactive`
  cards (exists today — keep), `motion-safe` guarded.
- **Overlay** — `shadow-lg` for dropdowns/sheets only.

No other shadows. A drop-shadow on text, chips, or section bands is a defect.

---

## 5. Colour roles

All colours through tokens (P3.6 rule stands: zero raw hex in `apps/web`).

### 5.1 Roles

| Role              | Token / class              | Rationing rule (checkable)                                                   |
| ----------------- | -------------------------- | ---------------------------------------------------------------------------- |
| Page              | `surface` (white)          | Default everywhere                                                           |
| Tone band         | `surface-sunken` (khadi)   | **≤ 2 bands per page**: hero + one proof/join band. Nothing else.            |
| Text              | `ink` / `ink-muted`        | `ink-muted` for metadata only — never for whole paragraphs                   |
| Primary action    | `primary` (brand teal 700) | **One solid per view** (P2). Also: links, active tab, focus accents          |
| Identity accent   | `terracotta`               | Brand moments only: logo rule, hero accent word, date tile. Never a CTA fill |
| Trust / authority | `indigo` (`accent-indigo`) | Authority badges, council/editorial marks, persona chips — only              |
| Outcome           | `success` (emerald 700)    | Success stories, completed states, verified ticks — only                     |
| Warmth / rules    | `saffron` ramp             | Hairline rules, `ring` focus, date-tile tint. Never text on tinted bg        |
| Crisis            | `danger`                   | Crisis nav item + destructive actions — only                                 |
| Category hues     | `Chip` tone map (15)       | Chips only. A category hue never colours a card body, band, or button        |

**The accent-rotation pattern is dead:** section N does not get colour N.
Teal is the only action colour on every page (Zerodha/Linear discipline);
terracotta/indigo/saffron/emerald appear only when they _mean_ something
(identity, authority, warmth, outcome).

### 5.2 Trust signalling (the Trust layer, made visible)

- **Authority badges** (editorial, expert, Saathi, council) render as indigo
  `Chip`s with a `ShieldCheck`/role icon — same place on every surface:
  directly after the name they qualify.
- **Verification counts** (`verifyCount`, endorsements) render with
  `ShieldCheck` in `ink-muted` + the number — never green, never a pill
  (numbers are facts, not rewards).
- Trust signals sit **adjacent to the action they de-risk** (Airbnb pattern):
  follower/verify counts next to "I can help", NGO badges next to "Donate via
  NGO", persona chips next to "Follow".

### 5.3 Contrast (hard floors, from the audit)

- 4.5:1 minimum for all text including on tinted bands; 3:1 for ≥ 24px/700.
- **Known failures to purge:** terracotta `#C45A3A` text at 12px on
  `saffron-50` (today's hero kicker — 4.07:1, AA fail); `saffron-700` body-size
  text on khadi (4.6:1 — passes but only at 16px+, never for `meta`);
  10px chip text (size floor fail regardless of contrast).
- Tinted backgrounds for text are limited to `surface-sunken`, `*-50` chips,
  and the date tile — each with its paired 700/800-step text colour.

---

## 6. Density & layout grammar

### 6.1 Card grammar — the unit card contract

One contract for every entity card (problem, milan, story, circle, mission,
template, member, org), on the `Card` shell:

```
[media | tile]   ← optional: real photo, map thumb, or date/category tile.
title            ← subhead 600, ink, line-clamp-2
fact line        ← meta: icon+locality · icon+count · age  (≥ 2 real facts)
[chip row]       ← ≤ 2 chips: category/status + 1 trust badge
[action]         ← ≤ 1: text link or ghost button, bottom-right
```

**Checkable rules:** every card shows ≥ 2 live facts (count, locality, date,
person); media is real (photo, map, avatar, date tile) or absent — **no
decorative gradient/icon placeholders**; one action max; `EntityMiniCard` is
the canonical fact-line implementation and gets re-skinned onto this contract
(today it already has the right bones — locality, likes, verified, age —
wrong tokens).

Member cards additionally always carry: avatar (photo or initials), default
persona chip, locality — never the bare name+initials of today's directory.

### 6.2 Rail grammar

- A `Rail` needs **≥ 4 items**; below that, render a grid/stack — a
  three-card rail that can't scroll is dead chrome (today's homepage rails).
- Card width on mobile shows **1.5 cards** (`w-[75%]` ≈ 270px at 360px
  viewport) — the half-card is the scroll affordance.
- Rail header is `SectionHeader` (tick stays, but tick colour = `primary` or
  the section's _meaning_ colour per §5.1 — not rotation) with the count and
  a **text** "See all (N)" link in the header row — never a centred solid
  pill below the rail (today's strongest-element-on-page mistake).
- Max **4 rails on the homepage**. More sections = a directory, not a home.

### 6.3 Page-header grammar (hub + detail pages)

Every non-home page opens with the same stack — nothing above it, no
full-width CTA inside it:

```
breadcrumb / back     ← meta, ink-muted, one line
[chip row]            ← category/status/severity chips, ≤ 3
H1                    ← title (Fraunces 700 — including problem titles & member names)
meta line             ← locality · date · author/reporter — real facts, meta size
action row            ← 1 primary (solid teal) + ≤ 2 ghost/outline (Follow, Share)
```

Hub pages (tag/locality/category) add: a 1–2 line editorial intro (`body`,
max 60ch) directly under the meta line, then content. **The page never opens
with its own emptiness** — counts of 0 are simply not rendered in the header
(today's tag hub announces "0 posts" twice before any content).

### 6.4 Detail-page anatomy (problem as canonical)

Two columns ≥ lg (main `2fr` + aside `1fr`), one column mobile, in this order:

1. **Page header** (§6.3)
2. **Evidence** — description, photos, data. Real content first.
3. **Status / progress** — where this entity is in the north-star flow
   (Reported → Verified → Ideas → Template → Circle → Story), rendered as a
   compact stepper; coached when a stage is empty (P5). This is the
   Change.org momentum pattern in SevaPremi terms.
4. **Participation** — stakeholders, ideas, comments; every block has a
   coached empty state with one inline action.
5. **Related** — same-tag / same-locality entities (SEO topical cluster),
   `EntityMiniCard` grid.
6. Aside (desktop): locality card, counts, share — never primary actions
   (those live in the header / sticky bar).

### 6.5 Sticky bottom action bar (mobile)

Detail pages own **one** `StickyActionBar` with the page's primary action
(+ ≤ 2 icon actions). It replaces — never stacks with — nudge bars; an anon
viewer gets the auth-gated primary ("Sign in to follow") in the _same_ bar.
Only the global tab bar may sit beneath it. Three fixed layers = defect.

### 6.6 Empty-state block

`EmptyStateCoach` (re-skinned, §10) is the only empty-state component:
coaching message (P5 formula: what's missing → why it matters → your move) +
one CTA. Bare "No X yet" text in page flow is a defect.

---

## 7. Motion

Motion is acknowledgement, not theatre. (`tailwindcss-animate` + View
Transitions; `motion-one` springs only for the bottom-sheet; no Framer.)

| Always allowed                                | Duration  | Never                                      |
| --------------------------------------------- | --------- | ------------------------------------------ |
| Card hover lift (`-translate-y-1` + shadow)   | 200ms     | Autoplaying carousels / cycling text       |
| Press/state feedback (`transition-colors`)    | 150ms     | Scroll-jacking, parallax                   |
| Accordion / sheet / dropdown open             | 200–250ms | Looping or attention-seeking animation     |
| Section fade-in-up, once, ≤ 8px travel        | 300ms     | Per-card stagger choreography              |
| View Transitions on list→detail (when stable) | ≤ 250ms   | Skeletons that animate harder than content |

Everything `motion-safe:`; reduced-motion shows final state. Nothing moves
after page-load settles (one paint, then silence — also what made the
homepage screenshot tooling time out today; a page that never goes idle is a
perf smell, not just a craft smell).

---

## 8. Voice & microcopy

Voice: a capable neighbour — warm, specific, zero jargon, zero hype. The
existing "Potlucks, open mics, study circles — RSVP and turn up." is the
benchmark sentence. Hindi/Indian-English terms the community uses (Saathi,
Milan, seva) are used naturally, not translated away.

### 8.1 CTA verb conventions

| Intent             | Verb pattern                 | Examples                                               |
| ------------------ | ---------------------------- | ------------------------------------------------------ |
| Primary commitment | **Verb + object**, ≤ 3 words | "I can help" · "Join this Circle" · "Report a problem" |
| Navigation         | "See all X (N)" / "Browse X" | "See all problems (25)"                                |
| Creation           | "Start/Add/Organize a X"     | "Organize a Seva Milan"                                |
| Identity           | "Become a X"                 | "Become a Tag Editor"                                  |
| External           | "Open X ↗"                   | "Open WhatsApp ↗"                                      |

Rules: no bare "Submit/Click here/Learn more/View more"; first person ("I can
help") only for the act of volunteering yourself; one verb style per page;
arrows only on navigation, never on commitment CTAs.

### 8.2 Empty-state coaching formula (hard rule 11)

`[what's missing, plainly] + [why the viewer matters] + [one verb CTA]`,
persona-aware via the CTA registry:

- Problem/ideas, anon: "No ideas yet. Lived nearby? Your observation could
  unlock this one. **Sign in to add an idea**."
- Profile/circles, owner: "You're not in any Action Circle yet — circles are
  where problems get solved. **Find one near Auroville**."
- Tag hub, local empty: "Nothing tagged #water within 5 km yet. 15 reports
  exist across India — **see how other localities handle it**." (And the hub
  _defaults_ to the tab that has content.)

### 8.3 Numbers, dates, places

Counts in en-IN grouping (`1,20,000`); dates `DD MMM YYYY` (IST), relative
under 30 days ("3d ago"); a locality name accompanies every count where it
applies ("12 solvers in Bengaluru") — numbers without place are noise on a
hyperlocal product. Internal scaffolding notes ("Tag Editor handover coming
soon", "Auto-populated description") never render publicly.

---

## 9. Reject list — the ten patterns we never ship again

Refs = audit screenshots, 12 Jun 2026 (page @ viewport).

1. **Pastel placeholder art** — gradient tile + centred line-icon as card
   media (homepage problems rail @ 360 & 1280). Real photo, map, date tile, or
   nothing.
2. **Accent rotation** — different brand colour per section/word/pill
   (homepage hero 4-colour headline; terracotta/indigo/teal "See all" pills).
   One action colour; meaning-mapped accents only.
3. **Equal-weight CTA rows** — 3 outline pills, same shape, three colours
   (homepage hero @ 360). One solid primary + quiet alternatives.
4. **Solid-pill "See all"** — tertiary nav with the page's strongest fill,
   centred under a rail (every homepage section). Text link in the header.
5. **Micro-caps labels** — 10px uppercase chips, 12px tracked kickers and
   section labels (chips everywhere; hero kicker; profile section headers
   @ 360). 12px floor, caps for chips/field-labels only.
6. **Bare-fact empty states** — "No stakeholders linked yet." / "0 posts
   tagged in the registry." ×2 above the fold, defaulting to the empty tab
   (problem detail; tag hub @ 1280). Coach formula (§8.2), content-bearing
   default tab, zero-counts unrendered.
7. **Tint banding** — alternating khadi/mint/white section stripes with
   saffron hairlines as fake rhythm (homepage @ 1280). ≤ 2 khadi bands;
   rhythm from spacing.
8. **Data-starved cards** — title-only template cards, name-only member
   cards, event cards that are 60% whitespace (homepage rails @ 1280;
   members directory @ 1280). Unit-card contract: ≥ 2 facts + trust signal.
9. **Fixed-bar pile-up** — sign-in nudge + tab bar + feature-request link
   stacked on 360px (problem detail @ 360). One page-owned action bar max.
10. **Away-pointing primaries** — "Report a similar problem" as the solid CTA
    on a problem's own page (problem detail @ 1280 & 360). The primary acts
    _on this entity_: I can help / Follow / Join.

---

## 10. Proposed token & primitive changes (→ Slice 0 of P3.7)

The P3.6 vocabulary survives intact. These are _additions/re-values_ —
listed separately per the P3.6 build-on rule. Detail + acceptance in the
plan file.

**`tailwind.config.ts`:**

1. `fontSize` scale tokens: `display`, `title`, `heading`, `subhead`, `body`,
   `meta` per §3.1 (size/line-height/weight tuples) — kills hand-rolled
   `text-2xl sm:text-3xl font-bold` drift.
2. Map existing CSS vars that have no Tailwind key today:
   `accent.terracotta|saffron|indigo` → `--accent-*`, `success` →
   `--accent-success`. Then **raw `emerald-*` / `red-*` classes in `apps/web`
   become lint-greppable defects** (use `success` / `danger`).
3. No new hex values. No dark-mode work.

**`packages/ui`:**

4. `Chip`: `text-[10px]` → `text-xs` (12px); category tones keep caps, add a
   `label` tone (sentence-case) for non-category chips.
5. `EmptyStateCoach`: re-skin onto `surface-sunken` / `ink-muted` / `Button`
   tokens (today: legacy `--border`/`--background` vars + hardcoded
   emerald-600 — the fourth colour dialect).
6. `EntityMiniCard`: re-skin onto `Card` shell + semantic tokens (emerald
   hovers → `primary`), keeping its fact-line anatomy (it's the §6.1
   reference implementation).
7. `Card`: add optional `CardMedia` slot (aspect-ratio'd `next/image` /
   map-thumb / date-tile slot) so real media has one home.
8. `StickyActionBar`: absorb the sign-in nudge use-case (anon variant) so
   pages can't stack bars.
9. New `Stepper` primitive (north-star progress, §6.4-3) — dumb, ≤ 6 steps,
   coached current-step slot.

**Retirements (grep-checkable):** legacy aliases `--background` /
`--foreground` / `--muted` / `--muted-foreground` banned in _new_ code (P3.6
already aliases them); `font-black` banned; `animate-*` loops banned.

> Dev note: new `tailwind.config.ts` tokens need `.next/cache` cleared in dev
> or the new utilities silently don't generate (existing ones keep working).

---

## 11. The gate — per-page checklist

Run on every new/redesigned page PR, against a 360px and a 1280px screenshot.
Every line is yes/no by looking:

- [ ] Exactly one solid `primary` action visible per view (P2)
- [ ] H1 + H2s in Fraunces at `title`/`heading` sizes; everything else Inter ≤ 2 weights (P4, §3)
- [ ] No text under 12px; caps only on chips/field labels (§3.1)
- [ ] ≤ 2 khadi bands; no mint/other tint bands; no accent rotation (§5)
- [ ] Accents map to meaning (teal action / indigo trust / emerald outcome / terracotta identity) (§5.1)
- [ ] Every card: ≥ 2 real facts, ≤ 2 chips, ≤ 1 action, no placeholder art (§6.1)
- [ ] Rails have ≥ 4 items + 1.5-card mobile peek, else grid/stack (§6.2)
- [ ] Page opens on §6.3 header stack; no zero-counts rendered in it
- [ ] Every empty state uses the coach formula with a CTA (§8.2)
- [ ] One page-owned sticky bar max; fixed chrome ≤ 25% at 360×740 (§6.5)
- [ ] CTA verbs follow §8.1; primary acts on this entity, not away from it
- [ ] Nothing animates after load settles; all motion `motion-safe` (§7)
- [ ] AA contrast on tinted backgrounds spot-checked (§5.3)
- [ ] No `--background`/`--foreground`/`--muted*` or raw `emerald-*`/`red-*`/hex in new code (§10)

Plus the standing hard rules: personas export, axe clean, 44px targets,
LCP < 2.5s on India 4G, JSON-LD/canonical/sitemap.
