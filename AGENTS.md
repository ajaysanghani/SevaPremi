# SevaPremi — Repo rules for Codex

Read [docs/approach.md](docs/approach.md) and
[docs/architecture.md](docs/architecture.md)
first. These rules are the guard-rails, not the plan. Open
architectural decisions live in
[docs/pending-decisions.md](docs/pending-decisions.md). The full
journey catalog is in [docs/journeys.md](docs/journeys.md). The help
system architecture is in [docs/help-system.md](docs/help-system.md).

## What SevaPremi is

A problem-resolution system, not a posting platform. The system is
event-driven on three layers (Intent, Trust, Action) — read
[docs/architecture.md](docs/architecture.md)
for the mental model.

> Problems trigger visibility. Personas determine actions.
> Authority determines trust. Endorsements determine priority.
> Missions drive execution. Outcomes feed back into trust.

## North-star flow

**Problem** _(community signals: like / verify / save / share / flag-private)_
→ **Ideas** _(open contribution from anyone)_
→ **Solution Template** _(authored by anyone; AI-screened; expert/editorial-verified before publish; reusable across localities)_
→ **Mission Circle** _(formed by ≤3 Changeleaders; anchored to one Solution Template; multiple Subprojects: Research / Funding / Events / Promotion / Outreach / Advocacy / Monitoring)_
→ **Stakeholders Invited** _(`problem_stakeholders` + `mission_circle_members`)_
→ **Progress Tracked** _(milestones at circle level or per subproject; obstacles logged)_
→ **Impact Measured** _(quantified outcomes per metric)_
→ **Success Story or Failure Story** _(captured mid-mission as interim, or at close as final; auto-prompt at 90 days stalled)_

There are 11 entry points that do NOT start with a Problem
(inspiration-first, template-first, mission-from-template, replication,
subproject-lead, stakeholder-invite-response, open-invite browse,
verifier work, funder-filter, CSR-criteria, reflection). See
[docs/journeys.md](docs/journeys.md) for the catalog.

## Hard rules

1. **RLS-first.** Every new table ships with an RLS policy and negative
   tests in the same PR. No public writes without a policy.
2. **Typed end-to-end.** Zod schemas in `packages/validators` are shared
   between client and server. No unvalidated user input anywhere.
3. **AI never silently writes.** Every agentic write lands in
   `ai_suggestions` and requires a human-accept action. Agent identity
   has **no** INSERT/UPDATE on domain tables — enforced at the DB.
4. **SEO is first-class.** Every public route ships with canonical,
   JSON-LD, hreflang, and a sitemap entry. CI audits this.
5. **Lighthouse budget.** LCP < 2.5s on the India 4G profile.
   Regressions block merge.
6. **Non-custody.** SevaPremi does not custody donated funds. `wallets`
   and `transactions` are for SevaPremi's own membership revenue only.
   Donations are tracked via `donation_referrals` (record, not hold).
7. **One table + its RLS + its UI per PR.** Small, reviewable changes.
8. **No backwards-compat shims for code that has not shipped.** If a
   feature has not reached users, refactor freely.
9. **Accessibility floor — WCAG 2.1 AA.** `eslint-plugin-jsx-a11y`
   errors block merge. Playwright runs `axe-core`. Color contrast
   4.5:1 minimum. Every public route is keyboard-navigable.
10. **PII is column-level.** `phone`, `email`, `full_address`,
    `precise_geo`, `aadhaar_last4`, `pan_last4`, `bank_account_last4`,
    `dob` are PII. Encrypt `aadhaar_*` / `pan_*` / `bank_*` with
    pgsodium. RLS limits visibility to owner + verified editorial.
    Logs and exports redact PII by default.
11. **Persona-aware UX.** Every new route declares the personas it
    serves via an exported `personas: Persona[]`. CTAs on shared
    entities render per the viewer's active personas (see "Smart
    visibility" below). No empty state ships without persona-shaped
    coaching copy.
12. **Help anchors on novel terms.** Every novel platform term
    (`Mission Circle`, `Solution Template`, `Inspiration`, `Verify`,
    `Endorse`, `Authority Badge`, `Subproject`, etc.) renders inside a
    `<HelpAnchor slug="…">` from `packages/ui`. Clicking opens a help
    drawer with a paragraph + link to the full `/help` article.

## Toolchain

- **Package manager: pnpm only.** Never `npm install` or `yarn`.
  `pnpm-lock.yaml` is the source of truth.
- **Format / lint before PR**: `pnpm lint && pnpm format && pnpm typecheck`.
- **DB workflow**: `pnpm db:generate` (migrations) → `pnpm db:migrate`
  → `pnpm db:seed` (idempotent only).
- **Don't run `pnpm dev` from Bash** — use the `preview_*` tools.

## Architecture boundaries

- **`apps/web`** — Next.js routes, pages, web-only UI. No domain
  primitives. No direct DB access.
- **`packages/ui`** — shared dumb components, including `<HelpAnchor>`.
  No data fetching, no business logic.
- **`packages/db`** — Drizzle schemas, migrations, seed scripts, DB
  client.
- **`packages/validators`** — Zod schemas shared client/server.
- **`packages/ai`** — every Codex / LLM call goes through here.
  Direct SDK imports outside this package are banned.
- **`packages/i18n`** — message catalogs, locale routing helpers.
- **`packages/analytics`** — PostHog wrapper, `useTrack()` hook,
  server `track()` helper. **Create if missing.**
- **`packages/config`** — shared config (eslint, tsconfig base, etc.).

## Defaults

- **Routes**: locale-prefixed. `/[locale]/problems/...`.
- **Components**: Server Components by default; client only when
  interactive.
- **State**: RSC + `fetch` + `revalidateTag`. Client state only when
  needed.
- **Mutations**: Server Actions. Client uses `useTransition` for
  optimistic updates.
- **Public reads as JSON**: Route Handlers under `/api/`. Route
  Handlers must not perform writes.
- **Forms**: React Hook Form + Zod, server actions on submit.
- **Loading & error**: every route segment under `app/[locale]/**`
  ships `loading.tsx` and `error.tsx`. Missing files block merge.
- **i18n**: `next-intl`. UGC goes to `*_i18n` sidecar tables; never
  overwrite the original. No hard-coded English in JSX — every
  user-facing string lives in a message catalog.
- **Icons**: `lucide-react` only.
- **Images**: `next/image` only, never `<img>`. Public assets via
  Supabase Storage; private via signed URLs.
- **Animation**: `tailwindcss-animate` for entrance / exit and
  micro-interactions. `motion-one` (~3.8 KB) only when spring physics
  is truly needed. **No Framer Motion.** Page transitions use the
  native View Transitions API.
- **No inline styles.** Tailwind classes only.
- **Comments in code**: default to none. Only when the _why_ is
  non-obvious.

## Personas, authority badges, and trust scores

### Personas (multi-select; drive CTAs)

| Persona                    | One-line                                        |
| -------------------------- | ----------------------------------------------- |
| Concerned Citizen          | sees, reacts, may report                        |
| Activist / Volunteer       | wants to join an existing effort                |
| Connector / Mobiliser      | rallies residents and networks                  |
| Changeleader               | wants to lead a mission                         |
| Domain Expert              | credentialed; verifies + authors templates      |
| Stakeholder Representative | NGO / gov / panchayat / RWA / school / hospital |
| Donor / Funder / CSR Head  | wants to fund verified missions                 |
| Inspiration Curator        | shares proven external content                  |
| Researcher / Journalist    | wants data, patterns, stories                   |
| Beneficiary                | the person being helped                         |

A user can hold multiple personas. Editorial / Moderator is internal
and not in this list. Personas are stored on `profiles.personas[]`.

### Authority badges (granted; drive trust weight)

Stored in `authority_credentials(user_id, kind, scope, evidence_url,
verified_by, verified_at, revoked_at, notes)`.

| Badge                 | Drives                                    |
| --------------------- | ----------------------------------------- |
| `verified_doctor`     | health validation weight                  |
| `verified_lawyer`     | legal validation weight                   |
| `verified_engineer`   | technical validation weight               |
| `verified_teacher`    | educational validation weight             |
| `verified_journalist` | narrative weight                          |
| `public_figure`       | amplification weight                      |
| `media_outlet`        | narrative weight                          |
| `local_authority`     | ground-trust weight (sarpanch, ward, RWA) |
| `ngo_official`        | institutional weight                      |
| `gov_official`        | institutional weight                      |

Badges are domain-scoped (`scope` column) so a `verified_doctor` does
not auto-validate civic-engineering problems.

### Trust score (computed, cached)

`user_trust_metrics(user_id, badges_count, problems_reported,
validations_given, missions_led, missions_succeeded,
endorsements_received_weighted, score, last_computed_at)` — refreshed
nightly via `pg_cron`. Score formula is in
[docs/pending-decisions.md](docs/pending-decisions.md) until locked.

## Reactions vs endorsements

Two distinct mechanisms. Don't conflate them.

### Reactions — lightweight, public count

- Table: existing `post_reactions(post_id, user_id, kind)` — composite
  PK allows multi-react per user.
- Kinds: `like`, `verify`, `save`, `share`. No `disgust`. Civil
  disagreement is currently out of scope.
- Counts denormalised on `posts` (`like_count`, `verify_count`,
  `save_count`, `share_count`).
- One user can hold multiple kinds on the same post simultaneously
  (e.g. like + verify + save).
- The `flag` action is private and goes to `post_flags`, never to
  `post_reactions`.

### Endorsements — heavy, weighted, evidence-bearing

- Table: `post_endorsements(post_id, user_id, kind, evidence_url,
comment, weight, granted_at, revoked_at)`.
- Kinds:
  - `validate` — Expert technical validation. Requires an authority
    badge in the relevant domain.
  - `verify_local` — Ground-truth from a local resident. Optional
    photo + geo-stamp.
  - `amplify` — Influence-driven signal boost. Restricted to
    `public_figure` / `media_outlet` / `verified_journalist` badges.
  - `fund_committed` — Donor pledge (not a custody event; informs
    priority).
- `weight` is derived from the endorser's authority badges in the
  relevant domain at grant time. Editorial can override; overrides are
  audited.
- Public and auditable. Revocations create a new row with `revoked_at`
  set; never DELETE.
- The Trust Engine ranks problems and missions using
  `Σ(endorsement.weight) + reaction_signals + recency_decay`.

## The four engines

Conceptual map for system behaviour. Implementation lives across
several modules; the boundary is documented in
[docs/architecture.md](docs/architecture.md).

- **Matching Engine** — personalised feed. Inputs: locality, personas,
  causes, authority badges. Output: ranked problems / missions /
  inspirations.
- **Trust Engine** — priority and visibility scoring from endorsements,
  reactions, expert validation, media coverage, recency.
- **CTA Engine** — for each `(viewer, entity)` pair, returns the set
  of allowed CTAs. See "Smart visibility" below.
- **Endorsement Engine** — weight calculation + revocation tracking +
  audit trail.

## Smart visibility (CTA Engine)

Same entity renders different primary CTAs to different personas.

Examples on a Problem:

- Citizen → "Add detail / Verify / Share"
- Volunteer → "Join existing mission"
- Expert → "Validate"
- Connector → "Mobilise residents"
- Donor → "Pledge funding"
- Influencer (`public_figure` badge) → "Amplify"
- Stakeholder Rep → "Respond on behalf of org"

Implemented in `apps/web/lib/cta/registry.ts` as a typed config table.
Eligibility checks are pure functions over `(viewer, entity, viewer's
authority_badges)`. No business logic in components — components only
render whatever the CTA Engine returns.

## Help system & feature requests

- **`<HelpAnchor slug="…">`** in `packages/ui` is the only sanctioned
  way to reference novel platform terms in JSX. Wraps the term, shows
  a small `?` icon, opens a side drawer with a paragraph + link to the
  full `/help` article. **Required by hard rule 12.**
- **`help_articles`** table: `(slug, title, locale, body_md,
persona_tags[], related_slugs[], published_at, updated_by)`. Editable
  by editorial. Public. Indexed for FTS.
- **`/[locale]/help`** is a first-class route — searchable,
  persona-organised (For Citizens / For Experts / For Stakeholders /
  For Funders / For Changeleaders / For Inspiration Curators), with
  glossary + how-tos + journey walkthroughs.
- **First-time experience**: persona picker (multi-select) + 60-second
  tour mapping the north-star flow to UI.
- **Empty states must coach**: "You haven't joined a circle yet —
  here's how to find one in your locality →".
- **Feature requests** at `/[locale]/help/feature-requests`, backed
  by `feature_requests(id, title, body, locale, requester_id,
status, vote_count, owner_user_id, created_at, updated_at)` and
  `feature_request_votes`. Statuses: `new | triaged | planned |
shipped | declined`. Linked from the help drawer.

## Migrations & schema parity

- All schema changes go through Drizzle + `supabase/migrations/`.
- Never edit schema via the Supabase dashboard in staging or prod.
- Every migration has a matching RLS update in the same commit.
- Apply with `supabase db push --linked` against Test, then re-link
  Live and repeat. Test first, always.
- **Schema parity check**: a `pnpm db:diff` script compares
  `information_schema` between Test and Live and fails CI if they
  diverge. Implement before first live data write.
- **Supabase MCP is bound to a different org — do NOT use it for
  SevaPremi.** CLI only for live.

## Seeding

- All seeds **idempotent** — `INSERT … ON CONFLICT (slug | external_id)
DO NOTHING`. Safe to re-run.
- Source of truth = `packages/db/src/seed/*.ts`. Don't archive after
  running — keep in git.
- **Manifest after every run**: write
  `packages/db/src/seed/.executed/<seed>.<env>.<git-sha>.json` with
  row counts + timestamps.
- **Test DB**: free to seed.
- **Live DB**: human approval per run. Gated by
  `LIVE_SEED_CONFIRM=YES_<YYYY-MM-DD>` env var.

## Storage buckets

| Bucket             | Access                 | Use                                            |
| ------------------ | ---------------------- | ---------------------------------------------- |
| `public-media`     | public, CDN-cached     | editorial covers, stakeholder logos, OG images |
| `user-uploads`     | public-read, RLS-write | user photos on problems / updates / impact     |
| `documents`        | private, signed URL    | MOUs, action plans, NGO letters                |
| `private-evidence` | private                | PII, faces, gov correspondence, KYC            |
| `ai-artifacts`     | private                | drafts pre-approval, transcripts, embeddings   |

Each bucket has its own RLS policy in the same PR that adds it.

## Tests

- **Unit**: Vitest. Co-located `*.test.ts` files.
- **Integration**: Playwright on public routes, per locale.
- **A11y**: `axe-core` runs in Playwright; violations fail the run.
- **RLS**: `pgtap` or TS-level. Every forbidden operation has a
  negative test that must fail.
- **CTA Engine**: snapshot test the `(persona × entity) → CTAs[]` map
  so regressions surface fast.

## AI usage

- All AI calls go through `packages/ai`. No direct SDK calls from
  `apps/web`.
- Every invocation logs to `ai_interactions`.
- Opus 4.7 for reasoning; Haiku 4.5 for classification / summarisation
  / high-volume.
- Prompt caching on for recurring prompts.
- AI moderation classifications write to `ai_suggestions`, not
  directly to a `flagged` column. Editorial reviews the queue.
- AI screens new Solution Templates and Inspirations for spam / safety
  before they enter the verifier queue.

## Observability

- **PostHog** — UI events, page views, conversions, feature-flag
  exposures. All capture through `packages/analytics`'s `useTrack()`
  (client) and `track()` (server). **No raw `posthog.capture()` in
  components.**
- **Event naming**: lowercase snake `<noun>_<verb>` —
  `problem_viewed`, `solution_proposed`, `mission_joined`,
  `endorsement_granted`.
- **Required props on every event**: `locale`, `entity_type`,
  `entity_id`, `stage` (north-star stage), `viewer_personas[]`.
- **Sampling**: dev = 0%; prod session-recording = 10%.
- **`audit_log` (DB)** — only for trust-relevant state changes:
  AI accept / reject, problem stage transitions, stakeholder
  commitments, donation referrals, role changes, badge grants/revokes,
  endorsement grants/revokes. Indexed on
  `(entity_type, entity_id, created_at)`. Partitioned by month;
  archive >12 months.
- **`ai_interactions` (DB)** — every LLM call. Don't double-log to
  `audit_log`.
- **Don't log in DB**: page views, scroll, mouse, generic clicks.

## SEO & OpenGraph

- **OG**: a single `apps/web/lib/seo/og.ts` exposes `buildOg(entity)`.
  Per-route-type entities (`Problem`, `Solution`, `MissionCircle`,
  `Stakeholder`, `Locality`, `Author`, `Inspiration`).
- **OG image**: dynamic by default via `/api/og/[type]/[slug]` using
  `next/og`. If the entity has a `static_og_image_url`, use that
  instead. If neither resolves, fall back to a branded default.
- **Locale-aware OG**: `og:locale` + `og:locale:alternate` for every
  available translation.
- **JSON-LD**: type per route — `Article` for problems / solutions,
  `Place` for localities, `Person` for authors, `Organization` for
  stakeholders, `Event` for events, `VideoObject` for inspiration with
  embedded video. Tested in CI.

## Stage moves & stagnation tracking

- **Who can move a problem along the flow**: editorial role and the
  problem's creator + assigned stakeholders. RLS-enforced.
- **`problem_stage_transitions`** — append-only log:
  `(problem_id, from_stage, to_stage, occurred_at, actor_id, reason)`.
- **`problems`** carries `current_stage` + `stage_entered_at`.
  `stalled` is computed (now − stage_entered_at vs. configured stage
  SLA).
- **`problem_obstacles`** — log every blocker as it surfaces.
  Categories: `funding`, `regulatory`, `stakeholder_unresponsive`,
  `data_missing`, `community_disagreement`, `expertise_gap`,
  `unclear_ownership`, `other`.
- **`problem_retrospectives`** — one row per closed problem (success
  or abandoned). Becomes the corpus for AI to surface patterns and
  the source of investor narratives.
- Stage SLAs: deferred. Default null until configured per
  `problem_type`.

## Comments (ship in P2, not P1.5)

- Single polymorphic `comments` table:
  `(commentable_type, commentable_id, body, author_id, ...)`.
- Authenticated users only. No anonymous comments.
- Flat list with one reply level. No deep threads.
- Soft-delete + `flagged_at` + `flagged_reason`.
- Rate limit: 1 comment / 30 s / user / entity.
- AI auto-classifies toxic / spam → writes to `ai_suggestions`.
  Editorial reviews queue.
- Editorial can lock comments per entity.

## Feature flags

- Use **PostHog feature flags** through `packages/analytics`. No new
  infra.
- Use only for: gradual rollouts (10 / 50 / 100%), kill switches,
  per-locality experiments.
- Don't use for what should be a git branch or a route gate.
- Every flag is declared with: owner, expiration date, removal-ticket
  link. Flags past expiration without action fail CI.

## Mobile-first contract

- Min width: **360 px**.
- Tailwind breakpoints standard: default → `sm:640` → `md:768` →
  `lg:1024` → `xl:1280`.
- **No `hidden md:block` to hide content on mobile.** Reflow instead.
- Tap targets ≥ 44 × 44 px. Sticky bottom action bar for primary CTAs
  on mobile.
- Use desktop space: dense grids, side panels. Apply `max-w-prose`
  only on long-form content.

## Dashboard sections (home feed)

Every signed-in home renders a persona-shaped feed with these standard
section slots (sections empty for personas they don't apply to):

- **Near You** — locality-matched problems and missions
- **Needs Attention** — high-urgency or high-stalled items in your
  domain
- **High Impact** — most-endorsed missions in progress
- **Your Contributions** — what you've authored / joined / endorsed
- **Suggested for You** — Matching Engine recommendations

## Pull requests

- Title starts with the phase and domain: `[P1/problems] …`.
- Body links the plan file for that phase.
- **Personas** section: which personas this serves and what their CTAs
  are.
- **Screenshots** section for any UI change.
- **RLS** section for any schema change — what policy, what negative
  test.
- **Observability** section for any user-facing change — what events
  are tracked, what `audit_log` rows.
- **Help** section: which `<HelpAnchor>` slugs were added or updated.

## Planning

- Every non-trivial change starts with a plan file under
  `C:\Users\ajay\.Codex\plans\` (or repo-local `.Codex/plans/`).
- Plans are reviewed by the human before code is written.

## Pending decisions

Open architectural decisions live in
[docs/pending-decisions.md](docs/pending-decisions.md). **Don't add a
feature whose backend is in that file without first checking the
default and the revisit trigger.** When you make a decision, move the
entry to `docs/adr/NNN-<title>.md` with the rationale.
