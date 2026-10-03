# SevaPremi — Product Backlog

> Living document. Update at the end of each coding session.
> Status: `shipped` | `active` | `next` | `planned` | `deferred`
> Size: XS (< 1h) · S (half-day) · M (1 day) · L (2–3 days) · XL (week+)

---

## Phase 0 — Foundation · ALL SHIPPED ✅

| Item                                                          | Size | Status  |
| ------------------------------------------------------------- | ---- | ------- |
| pnpm monorepo scaffold (7 packages)                           | L    | shipped |
| Next.js 15 App Router + all route segments                    | M    | shipped |
| CLAUDE.md repo rules                                          | S    | shipped |
| Design tokens (teal #176865, saffron #e0962a)                 | S    | shipped |
| Brand logo + favicon (SP monogram via ImageResponse)          | S    | shipped |
| Reddit-style AppShell (sidebar + navbar)                      | L    | shipped |
| SideNav: 2-level collapsible, 13 sections, 50+ items          | M    | shipped |
| Navbar: hamburger, search, location picker, language, Join    | M    | shipped |
| Location picker with pilot cities + map modal                 | S    | shipped |
| 23 Indian locales (en+hi live, 21 scaffolded)                 | M    | shipped |
| RTL support (Urdu, Kashmiri, Sindhi)                          | XS   | shipped |
| SEO-honest hreflang + sitemap (indexed = translated only)     | S    | shipped |
| 12 new Coming Soon routes with waitlist capture               | S    | shipped |
| CI: typecheck + lint + format + build                         | S    | shipped |
| GitHub repo: SevaPremi/sevapremi · main branch                | XS   | shipped |
| Supabase Test project linked (`gjwjltwyiowqmaiothqo`)         | XS   | shipped |
| .env.local wired (URL, anon key, service role, DB URL)        | XS   | shipped |
| docs: approach.md, architecture.md, data-model.md, roadmap.md | L    | shipped |

---

## Immediate — Before Phase 1 Coding Starts

| Item                                                          | Size | Status | Notes                                         |
| ------------------------------------------------------------- | ---- | ------ | --------------------------------------------- |
| Deploy to Vercel (connect GitHub repo)                        | S    | next   | Set NEXT_PUBLIC_APP_URL → sevapremi.com       |
| Cloudflare DNS proxy for sevapremi.com → Vercel               | S    | next   | WAF on from day one                           |
| Sentry project + `NEXT_PUBLIC_SENTRY_DSN` in env              | XS   | next   | Error budget baseline before any user traffic |
| PostHog project + `NEXT_PUBLIC_POSTHOG_KEY`                   | XS   | next   | Analytics event map must fire before launch   |
| Vercel preview deploy on every PR (confirm working)           | XS   | next   | Validate CI → preview pipeline                |
| Add Lighthouse CI step to `.github/workflows/ci.yml`          | S    | next   | Gate on LCP < 2.5s India 4G profile           |
| Wire Supabase SSR client utilities (`apps/web/lib/supabase/`) | S    | next   | server.ts + client.ts using `@supabase/ssr`   |
| Renovate bot config for automated dependency PRs              | XS   | next   | Keeps lucide, next-intl, drizzle current      |
| Store DB password + JWT secret in team password manager       | XS   | next   | Never in .env committed                       |

---

## Phase 1 — Directory MVP (Weeks 2–5)

### 1a · Database Schema + Migrations

| Item                                                    | Size | Status  | Acceptance criteria                                                                   |
| ------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------------------------- |
| Drizzle schema: `localities` with `ltree`               | M    | planned | State → District → Taluka → Ward → Pincode hierarchy; full ancestry queries via ltree |
| Drizzle schema: `locality_aliases` (multilingual names) | S    | planned | `(locality_id, locale, alias)` unique                                                 |
| Drizzle schema: `problem_categories` (3-level self-ref) | S    | planned | `depth` in 1..3 enforced; `slug`, `tsv`                                               |
| Drizzle schema: `tags`                                  | XS   | planned | Normalised, slug-indexed                                                              |
| Drizzle schema: `problems` + `problem_tags`             | M    | planned | `status`, `severity`, `slug`, `tsv`, `locality_id`, `category_id`                     |
| Drizzle schema: `stakeholder_kinds` lookup              | XS   | planned | 20+ enum rows seeded                                                                  |
| Drizzle schema: `solution_templates` (stub)             | S    | planned | Phase 5 fields stubbed; not nullable enforcement deferred                             |
| Drizzle schema: `government_schemes`                    | M    | planned | `ministry`, `eligibility`, `url`, `state_scope`, `sdg_ids`                            |
| Drizzle schema: `sdg_goals` + `sdg_targets`             | S    | planned | 17 goals, 169 targets                                                                 |
| Drizzle schema: `problem_schemes` M:N                   | XS   | planned |                                                                                       |
| Drizzle schema: `problem_stakeholders` M:N              | XS   | planned |                                                                                       |
| RLS policies for all Phase 1 tables                     | M    | planned | Positive read tests + negative write tests per table                                  |
| Migration `0001_phase1_localities.sql`                  | S    | planned | Drizzle-generated + manual RLS appended                                               |
| Migration `0002_phase1_problems.sql`                    | S    | planned |                                                                                       |

### 1b · Seed Data

| Item                                             | Size | Status  | Source                                       |
| ------------------------------------------------ | ---- | ------- | -------------------------------------------- |
| 28 states + 8 UTs (LGD codes)                    | S    | planned | data.lgdindia.gov.in                         |
| 700+ districts (LGD)                             | M    | planned | LGD CSV                                      |
| Talukas / sub-districts (LGD)                    | L    | planned | LGD CSV; large dataset                       |
| Ward-level data for pilot cities                 | L    | planned | Local body open data; manual for pilot wards |
| All India Post pincodes (19k+)                   | M    | planned | India Post public CSV                        |
| Problem categories (3-level, ~60 categories)     | S    | planned | Founder-curated                              |
| Top 100 national government schemes              | M    | planned | MyScheme.gov.in API                          |
| SDG goals + targets                              | XS   | planned | UN-published JSON                            |
| Pilot locality rich seed (problems × localities) | L    | planned | Manual; 50+ problems per pilot city          |

### 1c · Public Pages (SEO-complete)

Each page requires: canonical, JSON-LD, hreflang (en+hi), sitemap entry, Lighthouse green.

| Item                                                     | Size | Status  | JSON-LD type              |
| -------------------------------------------------------- | ---- | ------- | ------------------------- |
| Problems list (FTS + filters: category / locality / SDG) | L    | planned | `ItemList`                |
| Problem detail                                           | M    | planned | `Article` + `Place`       |
| Localities list (state/district/taluka hierarchy)        | M    | planned | `ItemList`                |
| Locality detail                                          | M    | planned | `Place`                   |
| Stakeholders directory                                   | M    | planned | `ItemList`                |
| Stakeholder detail                                       | M    | planned | `Organization` / `Person` |
| Solutions list                                           | S    | planned | `ItemList`                |
| Solution detail (stub)                                   | S    | planned | `HowTo`                   |
| Government schemes list                                  | M    | planned | `ItemList`                |
| Scheme detail                                            | S    | planned | `GovernmentService`       |

### 1d · Search + Filters

| Item                                                              | Size | Status  | Notes                              |
| ----------------------------------------------------------------- | ---- | ------- | ---------------------------------- |
| Postgres FTS (`tsv` column + `to_tsvector` trigger)               | M    | planned | `pg_trgm` for partial-match        |
| Search API route (`/api/search`)                                  | M    | planned | Debounced, locale-aware, paginated |
| Search UI (wired into header search bar)                          | M    | planned | Instant results dropdown           |
| Filters: category tree, locality hierarchy, SDG, stakeholder kind | L    | planned | URL-param driven for SEO           |

### 1e · Admin CMS

| Item                                  | Size | Status  | Notes                                            |
| ------------------------------------- | ---- | ------- | ------------------------------------------------ |
| Supabase RLS role: `saathi` + `staff` | S    | planned | Policies allow insert/update on directory tables |
| Admin route `/admin` gated by role    | S    | planned | Server-side role check; 403 if not staff/saathi  |
| Problem CRUD form                     | M    | planned | React Hook Form + Zod + server action            |
| Locality CRUD form                    | M    | planned |                                                  |
| Scheme import (bulk CSV upload)       | M    | planned |                                                  |
| Content moderation queue              | L    | planned | AI flag → human review → publish                 |

### 1f · Analytics + SEO Infra

| Item                                                                         | Size | Status  |                                          |
| ---------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------- |
| PostHog event map (page_view, waitlist_submit, search_query, filter_applied) | S    | planned | Define before any page ships             |
| Sitemap index (split > 50k URLs)                                             | M    | planned | Separate sitemap per entity type         |
| `next-sitemap` or custom `sitemap.ts` per entity                             | M    | planned | Dynamic regeneration via `revalidateTag` |
| robots.txt updated for all new routes                                        | XS   | planned |                                          |
| Structured data audit CI step                                                | M    | planned | Runs `schema-dts` validation             |

---

## Phase 2 — Accounts + Profiles (Weeks 6–7)

| Item                                                 | Size | Status  |
| ---------------------------------------------------- | ---- | ------- |
| Supabase Auth: mobile OTP via MSG91                  | M    | planned |
| Supabase Auth: Google OAuth                          | S    | planned |
| Supabase Auth: email magic link via Resend           | S    | planned |
| `users` + `profiles` Drizzle schema                  | M    | planned |
| `stakeholder_kinds` M:N to profiles                  | S    | planned |
| `organizations` + `org_members` schema               | M    | planned |
| Multi-profile UI (personal / family / org-rep)       | L    | planned |
| Follows: problem / locality / mission / profile      | M    | planned |
| Personalised home feed                               | L    | planned |
| Invite + referral tracking                           | M    | planned |
| DPDP scaffolds: `/account/export`, `/account/delete` | M    | planned |

---

## Phase 3 — Missions + Action Circles (Weeks 8–11)

| Item                                                    | Size | Status  |
| ------------------------------------------------------- | ---- | ------- |
| `missions` + `action_circles` + `circle_members` schema | L    | planned |
| `projects` + `milestones` + `tasks` schema              | M    | planned |
| Change Leader onboarding flow                           | L    | planned |
| Mission creation wizard                                 | L    | planned |
| Circle invite / open-join model                         | M    | planned |
| Supabase Realtime circle activity stream                | M    | planned |
| Public mission page (progress transparency)             | M    | planned |
| Pilot locality rich missions (3+ live missions)         | XL   | planned |
| First 5–10 Saathis onboarded                            | L    | planned |

---

## Phase 4 — Membership Wallet + Donation Referrals (Weeks 12–14)

| Item                                                     | Size | Status  | Critical constraint                                |
| -------------------------------------------------------- | ---- | ------- | -------------------------------------------------- |
| `wallets` + `transactions` schema                        | M    | planned | SevaPremi's own revenue only; no third-party funds |
| `membership_tiers` per stakeholder kind                  | S    | planned |                                                    |
| Razorpay integration (membership checkout)               | L    | planned | Order → webhook → ledger; idempotent               |
| `donation_referrals` schema                              | S    | planned | Record only; SevaPremi never custodies             |
| Mission donate CTA → NGO's own payment page              | M    | planned | Legal payee must be unambiguous on screen          |
| Razorpay webhook ingestion for referral confirmation     | M    | planned | NGO partner reports back                           |
| Public social-proof counters ("₹X raised via SevaPremi") | S    | planned | Labelled "reported by partner"                     |
| T&Cs + every donate CTA names legal payee                | S    | planned | Legal review required                              |

---

## Phase 5 — Solution Templates + Domain Experts (Weeks 15–16)

| Item                                                         | Size | Status  |
| ------------------------------------------------------------ | ---- | ------- |
| Domain Expert onboarding + vetting                           | M    | planned |
| `solution_templates` + `solution_template_steps` full schema | M    | planned |
| Template authoring UI (Markdown + structured fields)         | XL   | planned |
| Version history + review + publish flow                      | L    | planned |
| Clone-template-into-project flow                             | M    | planned |
| Public template library pages (SEO)                          | M    | planned |
| 20+ templates seeded (top 10 problem categories)             | XL   | planned |

---

## Phase 6 — AI Copilot + Voice + Deeper Multilingual (Weeks 17–20)

| Item                                                           | Size | Status  |
| -------------------------------------------------------------- | ---- | ------- |
| `ai_interactions` + `ai_suggestions` schema                    | M    | planned |
| Problem intake agent (classify → tags → schemes → title draft) | L    | planned |
| Matchmaker agent (user ↔ problem ↔ mission)                    | L    | planned |
| Saathi copilot (agentic, weekly plan, human-accept gated)      | XL   | planned |
| Voice intake: Bhashini ASR → structured fields → confirm       | XL   | planned |
| TTS play button on problem pages                               | M    | planned |
| Tamil, Marathi, Gujarati, Assamese message catalogs            | L    | planned |
| Machine-translated badge + human-edit flow                     | M    | planned |
| Moderation agent (PII, abuse, spam)                            | M    | planned |

---

## Phase 7 — Trust, Compliance, Impact (Weeks 21–22)

| Item                                                | Size | Status  |
| --------------------------------------------------- | ---- | ------- |
| DPDP audit: consent receipts, export, delete tested | M    | planned |
| Moderation SLA dashboards + appeals queue           | M    | planned |
| Impact framework: per-mission KPIs + SDG rollups    | L    | planned |
| Public impact ledger                                | M    | planned |
| Saathi verification badges                          | S    | planned |
| NGO onboarding checklist + public status flags      | M    | planned |
| Governance council + published platform policy      | L    | planned |
| Beneficiary verification flow                       | L    | planned |

---

## Operations & Infrastructure

### Middleware & Onboarding

| Item                                                                                      | Size | Status  | Notes                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HelpAnchor on welcome tour slides — "Mission Circle", "Solution Template", "Changeleader" | S    | planned | Rule 12 violation. Terms appear as plain text in slide body copy. Requires restructuring slide content so the term sits in a JSX node, then wrapping with `<HelpAnchor slug="…">`.                   |
| Tighten middleware `profileErr` to skip PGRST116 (no-profile-row errors)                  | XS   | planned | Currently fails open on **any** DB error. Should only fail open on infrastructure errors (schema missing, network), not `PGRST116` (missing profile row). Do after Live migration confirmed applied. |

### Database & Schema

| Item                                             | Size | Status   | Notes                                                              |
| ------------------------------------------------ | ---- | -------- | ------------------------------------------------------------------ |
| Schema parity check (Test vs Live columns)       | XS   | shipped  | Runs daily + after each Live DB deploy. Catches forgotten deploys. |
| Schema parity: extend to RLS policies            | S    | planned  | Query `pg_policies`; compare policy names + grant statements       |
| Schema parity: extend to indexes + constraints   | M    | planned  | Complete schema diff to catch missing perf-critical indexes        |
| Schema parity dashboard (PostHog event on drift) | S    | deferred | Alert on Live falling behind Test; feed into observability         |

### Dependencies & Security

| Item                                                                  | Size | Status  | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------- | ---- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upgrade `vitest` 3.2 → ≥ 4.1.0 (clears 6 dismissed Dependabot alerts) | S    | planned | 02 Jun 2026: 6 critical Dependabot alerts (vitest `--ui` server arbitrary file read/exec) **dismissed as `tolerable_risk`** — the UI server is never run/exposed (CI uses `vitest run`; vitest is dev-only, not in the prod bundle). Real fix = major bump to ≥ 4.1.0; needs a full `pnpm test` pass for v4 config/API changes. Also check why alert #45 was `runtime`-scoped (vitest may be mis-listed in `dependencies` vs `devDependencies` in one package). |

---

## Deferred / Post-Launch

| Item                                             | Notes                                           |
| ------------------------------------------------ | ----------------------------------------------- |
| React Native / Flutter app                       | Only after web conversion rate justifies it     |
| Typesense migration                              | When Postgres FTS latency or relevance degrades |
| DigiLocker / Aadhaar eKYC integration            | Phase 7+                                        |
| UPI deep links in mission pages                  | Phase 4+                                        |
| ONDC integration                                 | Post-launch                                     |
| Inngest for complex workflows                    | Only when `pg_cron` isn't enough                |
| Programmatic SEO: pincode × top-5 category pages | Post Phase 1 seed                               |
| Internationalisation beyond India (diaspora)     | Post-MVP                                        |
| Volunteer insurance layer                        | Before any physical-action missions             |
| Grievance redressal formal workflow              | Legal → Phase 7                                 |
| Partnership CRM for govt + large NGOs            | Internal ops tool                               |
