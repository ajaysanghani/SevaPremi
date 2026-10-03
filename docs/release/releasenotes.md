# SevaPremi — Release Notes

> Audience: team + investors.
> Format: what shipped · tech highlights · known gaps · next milestone.

---

## v0.1 — Phase 0: Foundation

**Released:** 2026-04-23
**Repo:** [SevaPremi/sevapremi](https://github.com/SevaPremi/sevapremi) · branch `main`
**Commits:** `2494be3` → `3d5b30b`

### What shipped

**Monorepo & infrastructure**

- pnpm workspaces monorepo with 7 packages: `web`, `db`, `ui`, `ai`, `i18n`, `config`, `validators`
- TypeScript end-to-end; strict mode; shared `tsconfig.base.json`
- CI pipeline: typecheck + lint + Prettier format-check + Next.js build on every push/PR
- GitHub repo live at `SevaPremi/sevapremi`
- Supabase Test project linked (Mumbai region); `.env.local` scaffolded with URL + keys

**Application shell**

- Next.js 15 App Router with Reddit-style layout
- Fixed 48px navbar: hamburger · logo · full-width search · location picker (10 pilot cities + map modal placeholder) · language dropdown · **Join** CTA
- Collapsible left sidebar (288px): 2-level expandable menu, 13 sections, 50+ navigation items covering every stakeholder and content category
  - Default open on desktop (≥1024px), overlay-drawer on mobile
  - Active-route auto-expand; animated chevron + `max-height` expand/collapse
- AppShell manages sidebar state; push layout on desktop, overlay on mobile

**Brand & design system**

- Logo: `SevaPremi सेवाप्रेमी` wordmark (`/brand/sevapremi-logo.png`)
- Mark: `sevapremi-mark.png` (square)
- Brand palette: teal `#176865` (Seva) + saffron `#e0962a` (Premi); full 11-step scales in Tailwind as `brand.*` and `saffron.*`
- Favicon: 32×32 + Apple 180×180, generated via Next.js `ImageResponse` (SP monogram) — no binary asset required
- Dark mode via CSS custom properties

**Internationalisation — 23 Indian languages**

- All 22 scheduled languages (8th Schedule) + English registered in routing
- URL structure: `localePrefix: 'as-needed'` → English at `/`, Hindi at `/hi/...`, Tamil at `/ta/...`
- Human-maintained catalogs: **English + Hindi** (full)
- 21 other locales scaffold to English with `noindex` until translations land
- hreflang + sitemap entries limited to translated locales (SEO-honest)
- RTL support (`dir="rtl"`) auto-applied for Urdu, Kashmiri, Sindhi
- Locale switcher grouped: "Available" vs "Coming soon"
- `SUPPORTED_LOCALES`, `LOCALE_LABEL`, `LOCALE_ENGLISH_NAME`, `RTL_LOCALES`, `isRtl()`, `hasTranslations()` all exported from `@sevapremi/i18n`

**Routes (all locale-prefixed)**
| Route | Status |
|---|---|
| `/` | Live — landing with 6-step loop |
| `/problems`, `/localities`, `/stakeholders`, `/solutions`, `/missions` | Coming Soon + waitlist |
| `/stories`, `/circles`, `/organizations`, `/funding`, `/media` | Coming Soon + waitlist |
| `/providers`, `/trending`, `/whats-new`, `/about`, `/saathi`, `/experts` | Coming Soon + waitlist |
| `/join` | Coming Soon + waitlist |

**SEO scaffolding**

- Canonical on all routes
- Dynamic sitemap (translated locales only, `x-default` → English)
- `robots.ts` — noindex for untranslated locale variants
- Per-locale `generateMetadata` with `robots: { index: false }` for non-translated locales
- Favicon + Apple icon via file-based metadata API (no `<link>` boilerplate)

**Packages**
| Package | What's in it |
|---|---|
| `@sevapremi/i18n` | 23-locale config, `loadMessages()`, RTL utils, en.json + hi.json catalogs |
| `@sevapremi/validators` | Zod schemas: `waitlistSchema`, `localitySchema`, `problemSchema` |
| `@sevapremi/ai` | Anthropic client singleton; `MODELS` constant (Opus 4.7 + Haiku 4.5); prompt-cache ready |
| `@sevapremi/db` | Drizzle config + postgres-js client; schema placeholder |
| `@sevapremi/config` | `APP_URL`, `DEFAULT_LOCALE` constants |
| `@sevapremi/ui` | Placeholder (shadcn/ui components land in Phase 1) |

**Documentation**

- `docs/approach.md` — 21-section investor/team narrative
- `docs/architecture.md` — stack table, SEO architecture, AI safety rails, security baseline
- `docs/data-model.md` — full ERD, entity reference, RLS policy summary
- `docs/roadmap.md` — Phase 0–7 with exit criteria
- `docs/backlog/backlog.md` — phased prioritised backlog
- `CLAUDE.md` — repo rules for Claude Code (RLS-first, typed end-to-end, small PRs, AI safety)

### Tech highlights

- **`loadMessages()` via static switch** — Next.js / Webpack can't code-split dynamic cross-package imports with template literals; switched to `switch`-based static imports in `@sevapremi/i18n`. Each locale is a separate chunk, still lazy-loaded.
- **Server-side `generateMetadata`** — per-locale `robots` field generated at request time so Google never indexes English content served at `/ta/...`.
- **ImageResponse favicon** — zero binary assets for the favicon; generated at `/icon` on every edge request. Resizable, scriptable, consistent with the brand.
- **AppShell composition** — `AppShell` is a client component that wraps server-rendered `children`. The sidebar toggle state lives in one place without prop-drilling into RSC territory.
- **`pnpm.onlyBuiltDependencies`** — Supabase CLI binary install works in pnpm 10's stricter lifecycle-script mode by explicitly listing it.

### Known gaps (not bugs — by design)

- **No live data** — directory pages are Coming Soon; no Drizzle schema migrated yet.
- **Search not wired** — header search bar is UI-only; no API route behind it.
- **Location picker is static** — pilot city list is hardcoded; no geolocation or map integration.
- **Auth not yet live** — `Join` button leads to Coming Soon; Supabase Auth not wired.
- **Fonts don't cover all 23 scripts** — Inter covers Latin; Devanagari/Tamil/Telugu/etc. fall back to system fonts. A multi-script font bundle (Noto Sans or Google Fonts subset) is Phase 1 work.
- **shadcn/ui not installed** — `@sevapremi/ui` is a placeholder; components land in Phase 1.
- **Vercel deployment not yet connected** — repo pushed; deployment pipeline pending.

### Next milestone — v0.2 (Phase 0 close-out)

- Vercel + Cloudflare deployment live at `sevapremi.com`
- Sentry + PostHog wired and reporting
- Lighthouse CI gate passing
- Supabase SSR client utilities in `apps/web/lib/supabase/`

---

## v0.2 — Phase 0 Close-out _(upcoming)_

_Pending deployment and observability wiring._

---

## Week of 2026-04-26 — P1.7 onboarding & help system + ops automation

**Status:** in flight. Multiple branches landed across the week.

### What shipped

**Help system foundation (P1.7.0 → P1.7.2)**

- `help_articles` table with composite PK `(slug, locale)`, FTS index,
  RLS public read of published rows, editorial-only write.
- 15 P1/P1.5 term articles seeded: `problem`, `idea`, `solution`,
  `stakeholder`, `locality`, `verify`, `editorial`, `share`, `save`,
  `flag`, `category`, `tag`, `like`, `view-count`, `moderation`. Each
  body is 200–400 words covering definition → why it matters →
  interaction → related terms.
- 10 persona-start articles: `start-citizen`, `start-activist`,
  `start-connector`, `start-changeleader`, `start-expert`,
  `start-stakeholder-rep`, `start-donor`, `start-inspiration-curator`,
  `start-researcher`, `start-beneficiary`. Each follows: what this
  persona does, what they will see, 5 numbered first actions, related
  terms.
- `<HelpAnchor>` primitive in `packages/ui` (client component, drawer
  via `?help=<slug>` URL state). HelpProvider wired in `AppShell`.
- `/[locale]/help` redesigned: hero + 3 start points + 6-step flow + 10
  persona guide cards + glossary essentials. All copy in i18n
  catalogs.
- `/[locale]/help/glossary` reorganised A–Z with 32 platform terms
  (15 with articles, 17 coming-soon), letter jump-nav, anchor IDs.
- `/[locale]/help/[slug]` renders article body via shared markdown
  renderer; locale fallback to English if locale row missing.
- First-pass HelpAnchor wraps on `/problems` h1, `/stakeholders` h1,
  problem-detail Stakeholder section h2 (hard rule 12 enforcement).

**Operational automation (P1.7.5)**

- `.github/workflows/ci.yml` extended with `pnpm test` step (covers
  Vitest unit + HelpAnchor coverage rule).
- `.github/workflows/db-deploy.yml` — Test deploys auto on merge to
  `main` when migrations or seed files change; Live deploys via
  manual workflow_dispatch gated by required reviewer on the
  `supabase-live` GitHub Environment.
- `docs/runbook.md` — operational playbook: daily flow, CI checks,
  DB deploys, rollback playbook, multi-session orchestration, common
  gotchas.
- Repo strategy: canonical repo is now `ajaysanghani/sevapremi`
  (personal). Org repo `SevaPremi/sevapremi` archived until first
  hire, at which point the repo will transfer to the org and Vercel
  upgrades to a team plan.

### Tech highlights

- **i18n compliance** — all new help UI strings live in
  `packages/i18n/messages/{en,hi}.json` under the `help` namespace
  (~200 keys). Hindi catalog mirrors structure with English
  fallbacks pending Phase 6 Bhashini translation.
- **HelpAnchor coverage Vitest rule** — walks `apps/web/app/**` for
  `<HelpAnchor slug="X">` and asserts every X has a matching row in
  the help-articles seed. Fails CI if any slug is unknown. Lives in
  `@sevapremi/validators` so vitest is already wired.
- **Idempotent help-articles seed** — `ON CONFLICT (slug, locale) DO
UPDATE` refreshes content on every run. Manifest written under
  `packages/db/src/seed/.executed/`.
- **One Vercel project, infinite previews** — every branch push gets
  its own preview URL via Vercel's GitHub integration. No per-worktree
  project needed.

### Known gaps

- Persona-start articles (`start-*`) require seed run against Live to
  appear at `/help/start-<persona>`. The DB-deploy workflow handles
  this once the GitHub secrets are configured.
- HelpAnchor wrap audit is first-pass — broader coverage will land
  alongside future routes as they ship.
- Authority Badge + Endorsement layer terms are listed in the glossary
  as "coming soon" — articles are deferred to P3.0+ when those
  features ship.
- P1.7.3 (feature requests) scaffold exists locally but is not yet on
  a branch — to be picked up next week.

### Next milestone

P1.7.1 — `profiles.personas[]`, `primary_locality_id`,
`tour_completed_at` columns + `/welcome` flow (persona picker, 60-sec
tour, locality picker). Unblocks per-persona home shells.

---

## v1.0 — Phase 1: Directory MVP _(target: Week 5)_

_First live data. Problems × localities indexed by Google._

---
