# Feature pages: retire /coming-soon, ship real pages

Status: **approved, ready to execute** (2026-10-04)

## Decisions (owner, 2026-10-04)

1. Of the 33 `/coming-soon/*` stubs, **24 become real pages** at their own slug.
2. **8 stubs are dropped.** Their URLs 308 to the closest live page.
3. **Learn and Grow merges into Samaj Vikas** as a "Learning tracks" section.
4. `/coming-soon` disappears entirely: the route folder, the middleware segment and every `/coming-soon/` href.
5. **`/crisis`**: owner approved publishing the national helpline numbers.
6. **`/localities`**: list all 28 states and 8 union territories as plain names. District and ward pages come later.
7. `/funding`, `/media` and `/whats-new` are **out of scope**. They keep `components/coming-soon.tsx`.

## The 24 pages

`:path+` (not `:path*`) is used wherever the base path is now a live page, so `/problems` itself never redirects.

| # | Page | Indexed | Old routes that 308 here |
|---|---|---|---|
| 1 | `/problems` | yes | `/problems/:path+`, `/trending` |
| 2 | `/problem-categories` | yes | `/categories/:path*` |
| 3 | `/tags` | yes | `/tags/:path+` |
| 4 | `/solution-marketplace` | yes | `/solution-marketplace/:path+`, `/blueprints`, `/solutions` |
| 5 | `/solution-blueprints` | yes | `/solution-blueprints/:path+`, `/blueprints/:path+`, `/solutions/:path+` |
| 6 | `/solution-experts` | yes | `/solution-experts/:path+` |
| 7 | `/solution-innovators` | yes | `/solution-innovators/:path+` |
| 8 | `/experts` | yes | `/experts/:path+` |
| 9 | `/solvers` | yes | `/solvers/:path+`, `/providers/:path*` |
| 10 | `/organizations` | yes | `/organizations/:path+` |
| 11 | `/action-circles` | yes | `/action-circles/:path+`, `/circles/:path*` |
| 12 | `/local-circles` | yes | `/local-circles/:path+` |
| 13 | `/missions` | yes | `/missions/:path+` |
| 14 | `/localities` | yes | `/localities/:path+`, `/locality-digest/:path*` |
| 15 | `/stories` | yes | `/stories/:path+`, `/inspiration/:path*` |
| 17 | `/sahayog-bazaar` | yes | `/sahayog-bazaar/:path+`, `/sevashop/:path*`, `/eco-bazaar` |
| 18 | `/crisis` | yes | `/crisis/:path+` |
| 20 | `/members` | yes | `/members/:path+`, `/people`, `/u/:path*` |
| 21 | `/help` | yes | `/help/:path+` |
| 23 | `/membership` | yes | `/membership/:path+` |
| 24 | `/join` | yes | `/join/:path+`, `/welcome/:path*`, `/dashboard/:path*`, `/limit-reached` |
| 25 | `/login` | **no** | `/login/:path+`, `/reset-password/:path*` |
| 26 | `/ideas` | yes | — |
| 31 | `/impact` | yes | — |

## Dropped and merged stubs

| # | Stub | 308 to |
|---|---|---|
| 16 | inspiration | `/stories` |
| 19 | learn-and-grow | `/samaj-vikas#learning-tracks` (merged, see below) |
| 22 | saathi (`/saathi/:path*` too) | `/be-a-sevapremi-saathi` |
| 27 | validate-queue | `/problems` |
| 28 | template-new | `/solution-blueprints` |
| 29 | event-new | `/sneh-milan` |
| 30 | amplify-queue | `/stories` |
| 32 | polls | `/explore` |
| 33 | my-contributions | `/join` |
| — | schemes (legacy, unlisted) | `/explore` |

Every `/coming-soon/<key>` URL and its `/en` twin 308s directly to the final page, with no chains. That covers all 24 pages above and every row in this table.

## Learn and Grow → Samaj Vikas merge

The two pages hold different kinds of content:

- **Samaj Vikas** is a catalog of structured **programmes** (courses), grouped by category.
- **Learn and Grow** is a library of **topics**: 10 categories with about 20 topics each, shown as chips.

The merged page frames them as two layers of one learning shelf.

1. Move `lib/learn-and-grow/taxonomy.ts` to `lib/samaj-vikas/learning-tracks.ts`.
   - Rename `LEARN_AND_GROW_CATEGORIES` to `LEARNING_TRACKS`.
   - Update the header comment: these are the topics that programmes will be built from.
2. Move `coming-soon/learn-and-grow/_components/Taxonomy.tsx` to `samaj-vikas/_components/LearningTracks.tsx`. It renders after the programme catalog.
3. On `/samaj-vikas`:
   - Section `<section id="learning-tracks">` with H2 "Learning tracks: 200 topics across 10 areas".
   - Intro: "Programmes are structured courses. Tracks are the wider library of topics people will be able to learn, teach or start a circle around."
   - Category jump-links (anchors per category slug).
   - A short line under the hero linking to `#learning-tracks`.
4. SEO for `/samaj-vikas`:
   - Update the description to cover both programmes and the 10 learning areas.
   - JSON-LD: keep `CollectionPage` and add `hasPart` with an `ItemList` of the 10 track categories.
   - Update the `lib/routes.ts` description to match.
5. Delete `app/[locale]/coming-soon/learn-and-grow/` (page, error, loading) and `lib/learn-and-grow/`.
6. Redirect `/coming-soon/learn-and-grow` → `/samaj-vikas#learning-tracks`.
7. Where the two overlap (mental well-being, sustainable living), keep both. Programmes link to the matching track anchor where it's obvious; don't dedupe the copy.

## Hard-rule guardrails

- **`/join`, `/login`, `/membership`:** static explainers. No form, no password field, no checkout. CTAs are WhatsApp, email or live pages.
- **`/membership`:** states the ₹365/year ("a rupee a day") plan; nothing is collected.
- **`/crisis`:**
  - Helplines are `tel:` links with a "last checked 2026-10-04" line.
  - No analytics on taps.
  - States clearly: "SevaPremi is not an emergency service. Call 112 first."
- **No fabrication:** no invented stats, testimonials, localities or partner names. Missions and blueprints that are examples are labelled "Example".

## Duplicate-content pairs

Each page in a pair gets a distinct search intent and links to its sibling.

| Pair | Angle A | Angle B |
|---|---|---|
| `/experts` / `/solution-experts` | All subject experts by domain; how to contribute knowledge | The reviewer role: verifying blueprints, advising circles |
| `/solution-marketplace` / `/solution-blueprints` | Hub: browse, compare, pick | What a blueprint is, its anatomy, the review process |
| `/solvers` / `/organizations` | All 13 solver types and how they help | How NGOs, schools and public bodies get a profile |
| `/action-circles` / `/local-circles` | Teams executing one blueprint | Interest and meetup circles; link to Sneh Milan |
| `/members` / `/join` | Who members are, what they do | Steps to become one today |
| `/stories` / `/impact` | Individual case stories | How change is measured |
| `/problems` / `/problem-categories` / `/tags` | Directory and how reporting works | Taxonomy by category | Cross-cutting themes |

## Architecture

1. **`lib/features.ts`**
   - Each feature gets `path`, `indexed` and `oldRoutes`.
   - Dropped stubs go in a `DROPPED` map, key → destination.
   - `featureRedirects()` emits `oldRoutes` → `path` and `/coming-soon/<key>` → `path` or the drop target, un-prefixed and `/en`.
   - Remove `conceptPath()`.
   - Keep `status: concept | live` for reactivation.
2. **`lib/localities.ts`**: `INDIA_REGIONS: { key, name, kind: 'state' | 'ut' }[]`, 36 entries.
3. **`lib/feature-pages/<slug>.ts`**: one typed `FeaturePageContent` per page:
   - title tag, description
   - H1, promise, problem paragraph
   - steps[3–4]
   - sections[] with anchor ids
   - personas with a one-line role each
   - startToday[3] (live internal links only)
   - faqs[3–5]
   - siblings[]
4. **`components/feature-page.tsx`**: a single Server Component that renders, in order:
   - "Early access" pill
   - H1 and promise, plus 2 CTAs
   - The problem
   - How it works
   - Sections (a section may take a custom slot, used by the localities grid and crisis helplines)
   - Who it's for
   - Start today
   - Related pages
   - FAQ (`<details>`)
   - "Bring it to your locality" band (`WaitlistLinks`)

   JSON-LD: `WebPage` + `BreadcrumbList` + `FAQPage`.
5. **`app/[locale]/<slug>/page.tsx`**: thin files, 24 of them. Each exports `personas` and `generateMetadata` via `pageMetadata()` (canonical and OG image), and renders `<FeaturePage>`.
6. **`lib/routes.ts`**: a `FEATURE_PAGES` block (priority 0.6; `/login` `indexed: false`) replaces `CONCEPT_PAGES`. Remove `'coming-soon'` from `EXTRA_ALLOWED_SEGMENTS`.
7. **Delete**:
   - `app/[locale]/coming-soon/`
   - `lib/learn-and-grow/` (moved first)
   - the `LEGACY_PLACEHOLDERS` map
   - i18n `comingSoon.*` keys used only by the deleted placeholders. Keep `comingSoon.swaVikas`, which Samaj Vikas uses.

## Navigation

- **Header** (desktop): Smart Human · Zero Phone Kids · **Explore** · About, with a **Join** button (`buttonVariants` primary) on the right.
- **Mobile bottom tabs**: Home · Smart Human · Zero Phone Kids · **Explore** · About.
- **`/explore`**: drop the `/coming-soon/` filter. The module cards link to the 24 pages.
- **Home page mandala**:
  - members → `/members`
  - problems → `/problems`
  - blueprints → `/solution-blueprints`
  - circles → `/action-circles`
  - crisis → `/crisis`
  - solvers → `/solvers`
  - missions → `/missions`
  - bazaar → `/sahayog-bazaar`
  - stories → `/stories`
- **Other hrefs**: replace the `/coming-soon/` links in:
  - ModuleGuide and LocalityExplainer
  - cocreation-hub
  - be-a-sevapremi
  - be-a-sevapremi-saathi (saathi → `/be-a-sevapremi-saathi`, help → `/help`)
  - charter
  - intro-slides
  - stakeholders/content/*

**Footer**: two new columns, plus additions to two existing ones.

| Solve (new) | Community (new) | Get involved (+) | About (+) |
|---|---|---|---|
| Problem Directory | Members | **Join SevaPremi** | **Help Centre** |
| Problem Categories | Organizations | **Membership** | |
| Tags | Solvers | (existing links) | |
| Share an Idea | Localities | | |
| Solution Marketplace | Action Circles | | |
| Solution Blueprints | Local Circles | | |
| Solution Experts | Missions | | |
| Solution Innovators | Impact Stories | | |
| Subject Experts | Impact | | |
| | Sahayog Bazaar | | |
| | Crisis Helplines | | |

`/login` isn't in the footer. It's linked from `/join` ("Already a member?").

## Page briefs

Voice: plain English, "you", short sentences, no hype. Each page is 600–900 words. Every page answers **"Can I use this today?"** honestly: not online yet, and here is what works right now.

1. **/problems: Problem Directory.** H1: "Every local problem, named once and tracked until it's solved."
   - Scattered complaints → one shared list.
   - Steps: report → neighbours confirm → match to blueprint and solvers → Action Circle acts.
   - Today: report on WhatsApp; problems are logged by hand.
2. **/problem-categories: Problem Categories.** H1: "Find the kind of problem you care about."
   - Sections: water, waste, roads and transport, safety, health, education, environment, digital well-being, livelihoods, governance.
   - Each has 2–3 sub-categories and a typical solver.
3. **/tags: Tags.** H1: "Themes that cut across every category."
   - Tag groups: seasons (#monsoon, #heatwave), people (#seniors, #children, #women), places (#schools, #markets), approaches (#low-cost, #volunteer-led).
4. **/solution-marketplace: Solution Marketplace.** H1: "Proven fixes for civic problems, ready to reuse."
   - Hub: browse by problem, compare, find an expert, back an innovator.
   - Links to pages 5–8.
5. **/solution-blueprints: Solution Blueprints.** H1: "A recipe for a civic fix that has already worked somewhere."
   - Anatomy: problem, steps, cost, time, people, pitfalls, proof.
   - Editorial review; what "verified" means.
   - Submit one by email.
6. **/solution-experts: Solution Experts.** H1: "The reviewers who make sure a blueprint will work here."
   - What they check, time commitment, how to become one.
   - Links to `/be-a-seva-mentor`.
7. **/solution-innovators: Solution Innovators.** H1: "The ventures and tools that make civic fixes cheaper and faster."
   - Who qualifies, links to blueprints, what they get, the no-sales-pitch rule.
   - Links to `/stakeholders/investor`.
8. **/experts: Subject Experts.** H1: "Your expertise, turned into action in someone's locality."
   - Domains; ways to contribute (author, review, mentor, answer).
   - Links to `/stakeholders/expert`.
9. **/solvers: Solvers.** H1: "Everyone who can fix a local problem, in one network."
   - Grid of the 13 solver types, each with one line and a link to its `/stakeholders/<kind>` page.
10. **/organizations: Organizations.** H1: "A place for every NGO, school, club and public body that serves a community."
    - Organisation types, what a profile will show, verification, no fee.
    - Today: email to be a pilot organisation.
11. **/action-circles: Action Circles.** H1: "Small teams that turn a blueprint into a result."
    - 5–15 people, one blueprint, one locality.
    - Roles, milestones, what "done" means, stalled circles.
12. **/local-circles: Local Circles.** H1: "Find your people nearby: readers, walkers, cooks, meditators."
    - How interest circles start and grow into civic action.
    - Today: Sneh Milan formats.
13. **/missions: Missions.** H1: "When one locality's fix should become every locality's fix."
    - Live: Zero Mobile Phone for Kids.
    - Labelled examples: clean water at schools, waste-segregated wards.
    - Governance; how CSR and donors back a mission.
14. **/localities: Localities.** H1: "SevaPremi, one locality at a time."
    - State → district → ward; the free weekly Locality Digest; bringing SevaPremi to your ward.
    - A grid of all 36 regions from `lib/localities.ts`, in two groups, as plain text (not links). JSON-LD `ItemList` of `AdministrativeArea`.
    - **States (28):** Andhra Pradesh, Arunachal Pradesh, Assam, Bihar, Chhattisgarh, Goa, Gujarat, Haryana, Himachal Pradesh, Jharkhand, Karnataka, Kerala, Madhya Pradesh, Maharashtra, Manipur, Meghalaya, Mizoram, Nagaland, Odisha, Punjab, Rajasthan, Sikkim, Tamil Nadu, Telangana, Tripura, Uttar Pradesh, Uttarakhand, West Bengal.
    - **Union territories (8):** Andaman and Nicobar Islands, Chandigarh, Dadra and Nagar Haveli and Daman and Diu, Delhi, Jammu and Kashmir, Ladakh, Lakshadweep, Puducherry.
    - CTA: "Don't see your ward yet? Message us to bring SevaPremi there."
15. **/stories: Impact Stories.** H1: "What worked, what stalled, and what the next locality should know."
    - Story format: before, who, what changed, cost, what stalled.
    - Section "Proven examples from elsewhere" (absorbs Inspiration).
    - Share a story by email.
16. **/sahayog-bazaar: Sahayog Bazaar.** H1: "Buy from the makers who make your community stronger."
    - SHGs, NGOs and disability-led makers.
    - Categories: Khadi, organic, handmade, plastic-free, millets, upcycled.
    - Seller vetting.
    - Today: message us for maker contacts.
17. **/crisis: Crisis Helplines.** H1: "Emergency help in India: the numbers to call first."
    - `tel:` list: 112 all emergencies, 100 police, 101 fire, 108/102 ambulance, 1098 children, 181 women, 1930 cyber fraud, 14416 Tele-MANAS, 1078 NDMA disaster, 14567 Elder Line.
    - What Crisis Response will add; how to volunteer.
18. **/members: Members.** H1: "The people behind every fix on SevaPremi."
    - Who members are, what they do, what a profile will show, privacy stance.
19. **/help: Help Centre.** H1: "How SevaPremi works, in plain words."
    - Glossary: Blueprint, Action Circle, Mission, Saathi, Sneh Milan, Solver, Locality, Samaj Vikas.
    - Best first step per role.
    - Contact.
20. **/membership: Membership.** H1: "A rupee a day for a better neighbourhood."
    - ₹365/year: member events, priority help, certificate badge, digest preferences.
    - Not open for payment yet; message us to be first.
21. **/join: Join SevaPremi.** H1: "Meet your neighbours. Fix one thing. Start today."
    - Three steps that work today: WhatsApp community, 10-Person Pledge, a Sneh Milan.
    - Then find your role.
    - "Already a member?" link to `/login`.
22. **/login: Sign in.** Noindex, about 150 words.
    - "Member accounts aren't open yet."
    - Links: `/join`, WhatsApp, email.
23. **/ideas: Share an Idea.** H1: "Have an idea that could fix something near you?"
    - What makes a good idea; how ideas become blueprints.
    - Send by WhatsApp or email with a prefilled template that asks for no personal details.
24. **/impact: Impact.** H1: "How we'll know SevaPremi is working."
    - Metrics: problems closed, people active, hours, blueprints reused.
    - The honest reporting promise, including failures; no invented numbers.
    - Links to `/stories`.

## Verification

`scripts/smoke.mjs` checks:
- All 24 pages and `/samaj-vikas` return 200.
- `/problems/x` and `/problems/x/y` return 308 to `/problems`, and `/problems` returns 200 (no loop).
- These return 308 to their final targets in one hop:
  - `/coming-soon/{problems,join,polls,saathi,idea-new,impact,learn-and-grow}`
  - `/en/coming-soon/problems`
  - `/inspiration/x`
  - `/trending`
- `/coming-soon/learn-and-grow` lands on `/samaj-vikas` (the fragment isn't sent over HTTP; check the `Location` header).
- `grep -r "/coming-soon/" apps/web` is empty outside `next.config.ts`, `lib/features.ts` and `scripts/smoke.mjs`.

Then run typecheck, lint, build and smoke against the production server. Also update `docs/reactivation.md`: going live means swapping the static page for the dynamic route and dropping its `oldRoutes` redirects.

## Execution

**Model:** Claude Opus 5.5, high effort. About 24 × 750 words of consistent copy, plus a redirect refactor where one wrong `:path*` loops.
