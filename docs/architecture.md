# SevaPremi — Architecture

> Companion to [approach.md](approach.md). Optimised for engineers,
> technical co-founders, and due-diligence reviewers.
>
> Version 0.1 · April 2026

---

## 1. System Overview

```
                           ┌──────────────────────┐
                           │      Cloudflare      │ WAF · CDN · DNS
                           └──────────┬───────────┘
                                      │
                           ┌──────────▼───────────┐
                           │   Vercel (Next.js)   │ RSC · ISR · Server Actions
                           │   apps/web           │ Locale-aware routing
                           └──────────┬───────────┘
                                      │
       ┌──────────────────────────────┼──────────────────────────────┐
       │                              │                              │
┌──────▼──────┐               ┌───────▼────────┐             ┌───────▼────────┐
│   Supabase  │               │ Upstash Redis  │             │  Claude API    │
│  Postgres   │               │  Rate limit    │             │  (Anthropic)   │
│  + Auth     │               │  Cache         │             │  Opus + Haiku  │
│  + Storage  │               └────────────────┘             └────────┬───────┘
│  + Realtime │                                                       │
│  + pg_cron  │                                              ┌────────▼───────┐
│  + Edge Fns │                                              │  Bhashini API  │
└─────────────┘                                              │  ASR · TTS     │
                                                             │  Translate     │
                                                             └────────────────┘
                                                             ┌────────────────┐
                                                             │ Railway        │
                                                             │ Embedding API  │
                                                             │ E5-base 768d   │
                                                             │ FastAPI · CPU  │
                                                             └────────────────┘
Outbound integrations:
  · Razorpay        — membership fee collection (SevaPremi's own revenue only)
  · MSG91           — SMS OTP (India-native)
  · Resend          — transactional email + magic links
  · Sentry          — errors
  · PostHog         — product analytics + feature flags
```

### Key stances

- **One-app-to-start.** Single Next.js app serves the public site, the
  authenticated dashboard, and the admin CMS. Separate services only
  emerge when load or team boundaries demand it.
- **Postgres is the source of truth.** Every piece of product state,
  including search index and audit log, is a Postgres row.
- **RLS is the firewall.** No table is public-writable by default. No
  bypass for AI agents.
- **Server-first rendering.** React Server Components for every public
  page; client components only where interactive. This is the SEO engine.

---

## 2. Repository Layout

```
sevapremi/
├── apps/
│   └── web/                        # Next.js 15 App Router
│       ├── app/
│       │   ├── [locale]/
│       │   │   ├── (marketing)/    # Landing, About, etc.
│       │   │   ├── problems/       # Directory — primary MVP surface
│       │   │   ├── localities/
│       │   │   ├── stakeholders/
│       │   │   ├── solutions/
│       │   │   ├── schemes/
│       │   │   ├── missions/       # Phase 3 (Coming Soon at MVP)
│       │   │   ├── circles/        # Phase 3
│       │   │   ├── wallet/         # Phase 4
│       │   │   ├── admin/          # Staff + Saathi CMS
│       │   │   └── layout.tsx
│       │   ├── api/
│       │   │   ├── auth/           # OTP, Google, magic link callbacks
│       │   │   ├── webhooks/       # Razorpay, Resend, MSG91
│       │   │   └── ai/             # Agent endpoints (all log-audited)
│       │   ├── sitemap.ts
│       │   └── robots.ts
│       └── next.config.ts          # Security headers, i18n, images
├── packages/
│   ├── db/                         # Drizzle schemas + RLS SQL
│   ├── ui/                         # shadcn/ui-based components
│   ├── ai/                         # Claude wrappers + prompt library
│   ├── i18n/                       # next-intl catalogs + Bhashini client
│   ├── validators/                 # Shared Zod schemas
│   └── config/                     # ESLint, tsconfig, tailwind presets
├── supabase/
│   ├── migrations/                 # SQL migrations — source of truth
│   ├── functions/                  # Edge Functions (webhooks, cron)
│   └── seed/                       # States, districts, pincodes, schemes
├── docs/                           # This folder
├── .github/workflows/              # CI
├── CLAUDE.md                       # Repo rules for Claude Code
└── README.md
```

---

## 3. Technology Choices (with reasoning)

| Layer                            | Choice                                                                                                           | Why                                                                                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                        | **Next.js 15 (App Router, RSC)**                                                                                 | Best-in-class SEO, server actions, image optimisation, streaming, and ISR for a content-heavy directory.                                                    |
| Language                         | **TypeScript** everywhere                                                                                        | Shared Zod schemas across client and server via `packages/validators`.                                                                                      |
| Data + Auth + Storage + Realtime | **Supabase (Postgres 15)**                                                                                       | Auth (OTP / Google / magic link) out of the box, RLS as a native policy engine, storage, realtime, edge functions.                                          |
| ORM                              | **Drizzle**                                                                                                      | SQL-first, RLS-friendly, trivial to review in PRs. Avoids Prisma's heavier generated client.                                                                |
| UI                               | **Tailwind + shadcn/ui + Radix**                                                                                 | Accessibility, RTL/LTR safety, fast dev, Indian-script friendly.                                                                                            |
| Forms                            | **React Hook Form + Zod**                                                                                        | Same Zod schema on server (server actions / API routes).                                                                                                    |
| i18n                             | **next-intl + ICU**                                                                                              | SSG-friendly, per-route locales, correct `hreflang`.                                                                                                        |
| Voice / Translation              | **Bhashini primary**, **OpenAI Whisper** fallback                                                                | Indian-language sovereign stack, with a reliable fallback.                                                                                                  |
| AI                               | **Anthropic Claude** — Opus 4.7 (reasoning) + Haiku 4.5 (volume), prompt caching on                              | Quality + cost balance; caching critical for recurring agents.                                                                                              |
| Payments                         | **Razorpay** primary, **Cashfree** fallback                                                                      | UPI-first, India-native; used for **membership fees only**.                                                                                                 |
| Search                           | **Postgres FTS + `pg_trgm`** → **Typesense** later                                                               | Cheap to start, swap when directory scales.                                                                                                                 |
| Semantic search                  | **multilingual-E5-base**, self-hosted on **Railway** (FastAPI + `sentence-transformers`), stored in **pgvector** | Predictable cost, DPDP-aligned data sovereignty, open-weights alignment with civic-tech brand. Model swappable via `model` + `dim` columns on `embeddings`. |
| Jobs / Cron                      | **Supabase Edge Functions + pg_cron**; **Inngest** only when workflows justify it                                | Avoid a separate worker process until necessary.                                                                                                            |
| Email / SMS                      | **Resend** (email / magic link), **MSG91** (India SMS OTP)                                                       | Indian delivery parity.                                                                                                                                     |
| Observability                    | **Sentry** (errors) + **PostHog** (analytics, flags, replay)                                                     | Covers errors + product telemetry + experimentation.                                                                                                        |
| Rate limit / cache               | **Upstash Redis**                                                                                                | Edge-compatible, pay-per-request.                                                                                                                           |
| Hosting                          | **Vercel** (web) + **Supabase Cloud** (DB)                                                                       | Preview-per-PR, minimal ops until scale demands migration.                                                                                                  |
| CDN / DNS / WAF                  | **Cloudflare** in front of Vercel                                                                                | WAF, bot control, backup image transforms.                                                                                                                  |
| CI                               | **GitHub Actions**                                                                                               | Typecheck, lint, unit, migration check, Lighthouse budget, SEO audit.                                                                                       |

### Why not

- **Prisma** — heavier client, trickier with RLS.
- **Firebase** — weaker SQL and SEO story for a content-driven platform.
- **Separate NestJS backend** — unnecessary overhead when Next.js Server
  Actions + Supabase RLS cover the MVP.
- **Stripe for India donations** — SevaPremi does not route donations.
  For membership, Razorpay's UPI-first flow is strictly better.

---

## 4. Environments, Deploy, and Branching

- **Environments**: `local` (Supabase via Docker) → `preview` (Vercel
  preview per PR + ephemeral Supabase branch) → `staging` (persistent
  Supabase project) → `production`.
- **Branching**: trunk-based `main` with short-lived feature branches.
  Preview deploy on every PR, CI-gated.
- **Migrations**: Drizzle migrations committed; applied via Supabase CLI
  in CI. Dashboard schema edits in staging/prod are forbidden.
- **Secrets**: Vercel env vars + Supabase vault. `.env.example` committed,
  real `.env` never.
- **Custom domain**: `sevapremi.com` → Vercel, Cloudflare proxied.
- **Backups**: Supabase PITR from day one; nightly `pg_dump` to object
  storage in a second region.

### Release gates in CI

1. `tsc --noEmit` passes.
2. ESLint passes.
3. Unit tests pass (Vitest).
4. Drizzle migration dry-run succeeds.
5. `pgtap` (or TS-level) RLS test suite passes — negative tests for
   illegal reads/writes must fail to do anything.
6. Playwright smoke suite on public routes passes.
7. Lighthouse budget met on a sampled route (LCP < 2.5s on 4G India
   profile).
8. SEO audit: every public route has canonical, JSON-LD, hreflang,
   sitemap entry.

---

## 5. Security Baseline

- **RLS on every table.** No public writes without a policy. Negative
  tests enforce this.
- **Server-only secrets.** API keys, service-role tokens, third-party
  webhooks — never shipped to the client bundle.
- **PII minimisation.** Phone / email encrypted at rest where feasible;
  masked in logs. Kids' profiles are never public.
- **Append-only audit.** `activity_events` table is insert-only. Donation
  ledger chains are hashed so tampering is detectable.
- **Rate limits.** Upstash on auth endpoints, write endpoints, AI
  endpoints.
- **File uploads.** Size + MIME gated, signed URLs only, scanned on the
  edge function.
- **Moderation.** AI moderation on create; human escalation queue;
  publicly documented appeal process.
- **Security headers.** Strict CSP, HSTS, X-Frame-Options, referrer
  policy — enforced in `next.config.ts`.
- **Supply chain.** `pnpm audit` + Renovate. Signed commits optional in
  Phase 0, required by Phase 4.
- **DPDP hooks.** `/account/export` and `/account/delete` scaffolded
  Phase 2 and required by Phase 7.

### AI safety rail (critical)

- Every agent writes only to `ai_suggestions` and `ai_interactions`.
- Promotion to domain tables requires a human-accept action recorded
  with `accepted_by` and `accepted_at`.
- RLS enforces this at the database: agent keys cannot INSERT/UPDATE on
  domain tables.
- Negative tests per agent assert that direct writes fail.

---

## 6. SEO Architecture (First-Class)

1. **URL scheme** — stable, human-readable, indexable:
   - `/problems/[state]/[district]/[slug]`
   - `/localities/[state]/[district]/[locality-slug]`
   - `/stakeholders/[kind]/[slug]`
   - `/solutions/[slug]`
   - `/missions/[slug]`
   - `/schemes/[slug]`
2. **Rendering** — Server Components + ISR; `revalidateTag` on content
   edit.
3. **Sitemaps** — dynamic `sitemap.ts`, segmented per entity; sitemap
   index when > 50k URLs.
4. **Structured data** — JSON-LD per page type: `Article` (problem),
   `Place` (locality), `Organization` (stakeholder), `HowTo` (solution),
   `Event` (mission milestones).
5. **hreflang** — emitted automatically by `next-intl` for every public
   page.
6. **Canonical URLs** — explicit per route, cross-locale handled.
7. **Topical clusters** — each problem page links its locality, its
   stakeholders, its schemes, its related missions. Classic topical SEO.
8. **Perf budget** — LCP < 2.5s on the India 4G profile; enforced in CI.
9. **Programmatic SEO** — pincode × top-5-category pages once seed data
   lands.

---

## 7. Internationalisation & Voice

- **Code strings**: `packages/i18n/messages/{en,hi,...}.json` managed by
  `next-intl`.
- **Content (user-generated)**: sidecar `*_i18n` tables keyed by
  `(entity_id, locale, field)` with a `source` flag of `human` or
  `machine`. Display a "machine translated" badge until a human edits.
- **Translation pipeline**: on create / edit, enqueue Bhashini
  translation; cache result; serve with correct `lang` attribute.
- **Voice intake**: ASR (Bhashini / Whisper) → Claude structured-output
  prompt → user confirm → `ai_suggestions` → accept.
- **TTS**: "play this page" button on every public problem page.

---

## 8. AI / Agentic Layer

All AI calls go through `packages/ai` so every invocation is logged to
`ai_interactions` with model, prompt, tokens, latency, and outcome.

**Agents (launch scope)**

1. **Problem intake** — category (L1/L2/L3), tags, scheme links, public
   title draft.
2. **Matchmaker** — user ↔ problem ↔ mission pairings for the home feed.
3. **Saathi copilot** — agentic weekly plan, stale-problem detection,
   outreach drafts. Human-accept on every write.
4. **Solution blueprint drafter** — helps Domain Experts turn notes into
   structured, cloneable templates.
5. **Circle digest** — weekly summary for members + funders.
6. **Moderation** — abuse, PII, spam.

**Principles**

- Prompt caching enabled on all recurring prompts.
- Opus 4.7 for high-stakes reasoning; Haiku 4.5 for summarisation,
  classification, high-volume calls.
- Every agent uses structured outputs (Zod-validated).
- No agent has write access to domain tables. Period.

---

## 8a. Embedding Service (self-hosted)

A separate always-on runtime that converts text to vectors for semantic
search, problem deduplication, and clustering.

- **Model**: `multilingual-E5-base` — 768 dimensions, strong multilingual
  retrieval, CPU-friendly. Chosen over hosted APIs (Voyage, Cohere,
  OpenAI) for predictable cost, DPDP-aligned sovereignty, and open-weights
  alignment with SevaPremi's civic-tech brand.
- **Host**: Railway, **always-on tier** (no sleep — cold starts would
  break live `REPORT_PROBLEM` UX).
- **Repo**: separate from the monorepo (`sevapremi-embeddings`) because
  it's Python; avoids mixing runtimes in Turbo.
- **API**:
  - `POST /embed` — single text; body `{ text, kind: "query"|"passage" }`.
  - `POST /embed/batch` — up to 32 items; used by re-embedding jobs.
  - Auth via `X-SevaPremi-Key` header; secret lives in Vercel env
    and Railway env.
- **E5 convention**: prefix is applied server-side — callers send
  `kind: "query"` for live searches and `kind: "passage"` for stored
  docs. Never let a call site build the prefix.
- **Storage**: `embeddings` table (pgvector 768) with `subject_type`
  - `subject_id` + `model` + `dim` columns. Model upgrades are a
    background re-embed + flag flip, no downtime.
- **Rate limit**: Upstash on the Next.js side, 60 req/min per user.
- **Pre-lock eval**: E5-base vs MuRIL vs AI4Bharat IndicSBERT across
  100 utterances in Hi/Ta/As/Gu/Hinglish before PR4.
- **Escape hatches**:
  - If Bhashini ASR latency degrades in pilots → co-host
    **AI4Bharat IndicConformer** on the same Railway service.
  - If embedding throughput > 20 req/sec sustained → move to GPU tier
    or Modal / Replicate.

See plan:
[voice-first-discovery-and-agentic-templates.md §5.7](../.claude/plans/voice-first-discovery-and-agentic-templates.md).

---

## 9. Data & Integrations

- **Public data** (refreshed on schedule):
  - States / Districts / Talukas / Wards / Pincodes — LGD + India Post.
  - Government Schemes — data.gov.in + state portals.
  - Census indicators — Census 2011 baseline, refreshed when updates
    appear.
  - SDG taxonomy — UN SDG API / curated dataset.
- **Outbound webhooks** (listeners):
  - Razorpay — our membership fee confirmations.
  - NGO payment partners (Razorpay Route / Cashfree / others) — donation
    referrals, where the NGO opts to share back.
  - MSG91 — SMS delivery status.
  - Resend — email events.

---

## 9a. Location Layers (geographic vocabulary)

Geography in SevaPremi follows a single canonical vocabulary — **Location
Layers** — defined in [ADR 001](adr/001-location-layers.md) and refined
in [ADR 004](adr/004-location-layers-v2-renames.md). Nine human-centric
layers, finest → coarsest, universal across rural / semi-urban / metro
pilots. Every locality row in the DB carries exactly one `layer`; every
URL segment under `/[locale]/localities/...` corresponds to one layer.

| #   | Layer             | Code id         | Purpose                                        | OSM admin_level |
| --- | ----------------- | --------------- | ---------------------------------------------- | --------------- |
| 1   | **Neighbourhood** | `neighbourhood` | Action — walkable 10–15 min unit               | 11              |
| 2   | **Locality**      | `locality`      | Identity — the place you say you're from       | 10              |
| 3   | **Area Cluster**  | `area_cluster`  | Collaboration — connected nearby communities   | 7               |
| 4   | **Sub-Region**    | `sub_region`    | Sub-city slice (Western Suburbs, South Mumbai) | —               |
| 5   | **City**          | `city`          | Urban / economic anchor                        | 8               |
| 6   | **District**      | `district`      | Administration                                 | 6               |
| 7   | **State**         | `state`         | Policy & culture                               | 4               |
| 8   | **Macro Region**  | `macro_region`  | Multi-state cultural / geographic belt         | —               |
| 9   | **Country**       | `country`       | Nation                                         | 2               |

Two layers (`sub_region`, `macro_region`) have no standard OSM polygon
— they are curated unions, not admin entities. Their `osm_admin_level`
column is `NULL`.

**Map-tech bridge.** `localities.osm_admin_level` is the canonical join
key for integrating any map vendor (OpenStreetMap, Mapbox, MapTiler,
LocationIQ, Google Places). The human axis lives in `layer`; the
machine axis lives next to it. Vendor types are mapped through a
translation table — never assigned directly to `layer`. (Note: Google
Places' `locality` type means the _city_, the opposite of SevaPremi's
`locality`. The bridge handles this.)

**Planning Regions overlay.** NCR, MMR, BMRDA, CMDA, KMDA, HMDA, and
similar statutory metropolitan / multi-state planning entities do **not**
sit in the 9 layers — they are governance overlays modelled by a sidecar
table (`planning_regions` + `locality_planning_regions` M:N). See
[ADR 005](adr/005-planning-regions.md). URL namespace:
`/[locale]/regions/<slug>`. Map rendering: toggleable boundary overlay,
not a base layer.

**Implementation gating.** P2.2 lands the `localities.layer` column +
`osm_admin_level` column + validator export of `LOCATION_LAYERS`. P2.x
follow-ups: `planning_regions` migration, `jurisdiction_scope`
realignment (11 enum values → 9 layers), help-articles seed for
Neighbourhood / Sub-Region / Macro Region / Planning Region.

---

## 10. Observability

- **Sentry** — backend + frontend errors, traces, release health.
- **PostHog** — page + event analytics, funnels, session replay (with
  privacy masks), feature flags, experiments.
- **Supabase logs** — retained for 7 days; exported to object storage
  nightly.
- **Custom events** — every product action emits to PostHog _and_ to
  `activity_events` in the DB.
- **Dashboards**:
  - Growth — activation, repeat, K-factor.
  - Directory health — pages created, edited, search hit rate.
  - Missions — active, stalled, outcome rate.
  - Trust — moderation queue depth, appeals open.
  - AI — cost, latency, accept rate per agent.

---

## 11. Open Technical Questions

1. ~~Closure-table vs `ltree` for locality hierarchy~~ — **resolved** by
   [ADR 002](adr/002-locality-canonical-paths.md): `parent_id` walk +
   materialised `path text[]` + `canonical_url_path UNIQUE`. PostGIS for
   geometry; no `ltree` extension needed.
2. When (not whether) to move search from Postgres FTS to Typesense —
   trigger at search latency > 300ms P95 on the directory.
3. When to split the web monolith — trigger when admin/CMS usage
   dominates a single deploy's memory envelope or a separate team needs
   independent release cadence.
4. Mobile app strategy — PWA first; React Native / Flutter only after
   the web converts well in pilots.
