# SevaPremi — Repo rules for Claude Code

Full doc index: [docs/INDEX.md](docs/INDEX.md).

Read first:

- [docs/approach.md](docs/approach.md) — why
- [docs/architecture.md](docs/architecture.md) — how (system + three-layer model)
- [docs/runbook.md](docs/runbook.md) — ops (read before any infra change)
- [docs/pending-decisions.md](docs/pending-decisions.md) — open architectural decisions

These rules are guard-rails, not the plan.

## What SevaPremi is

A problem-resolution system on three layers — **Intent** (personas drive CTAs), **Trust** (authority badges + endorsements), **Action** (four engines: Matching / Trust / CTA / Endorsement). Detail in [docs/architecture.md](docs/architecture.md).

> Problems trigger visibility. Personas determine actions. Authority determines trust. Endorsements determine priority. Missions drive execution. Outcomes feed back into trust.

## North-star flow

**Problem** → **Ideas** → **Solution Blueprint** (AI-screened + expert-verified) → **Action Circle** (≤3 SevaLeaders + subprojects) → **Stakeholders Invited** → **Progress Tracked** → **Impact Measured** → **Success or Failure Story**.

11 entry points do NOT start with a Problem. See [docs/journeys.md](docs/journeys.md).

## Modules

Each module has its own one-page doc.

- **Foundations** — cross-cutting infra: [docs/foundations/](docs/foundations/)
- **Units** — 8 revenue units (Membership / Sneh Milan / Yatra / Samaj Vikas / Kendra / Saathi / Mentor / Sahayog Bazaar): [docs/units/](docs/units/)
- **Community** — content + action layer (Groups / Orgs / Missions / Problems / Categories / Stories / Webinars / Ads / Collaborations / Crisis): [docs/community/](docs/community/)
- **Governance** — role ladder, 4 councils, super-admin: [docs/governance/](docs/governance/)

Build sequence: P3.0 Foundations → P3.1 Membership → P3.2 Programs → P3.3 Action → P3.4 Commerce → P3.5 Governance. Active plan: `.claude/plans/`.

## Repo & deploy

- **Canonical repo:** `ajaysanghani/sevapremi`. Vercel deploys from here. `main` → production; other branches → preview URLs.
- **Database deploys via GitHub Actions, never from a laptop.** Test auto-runs on `main` merges touching migrations. Live requires manual `workflow_dispatch` + human reviewer on `supabase-live` Environment.

## Hard rules

1. **RLS-first.** Every new table ships with an RLS policy + negative tests in the same PR.
2. **Typed end-to-end.** Zod schemas in `packages/validators` shared client/server. No unvalidated user input.
3. **AI never silently writes.** Every agentic write lands in `ai_suggestions` and requires a human-accept action. Agent identity has **no** INSERT/UPDATE on domain tables — enforced at the DB.
4. **SEO is first-class.** Every public route ships canonical, JSON-LD, hreflang (en-IN only for now), sitemap entry. CI audits.
5. **Lighthouse budget.** LCP < 2.5s on India 4G. Regressions block merge.
6. **Non-custody.** SevaPremi does not custody donated funds. `wallets` / `transactions` are for SevaPremi's own revenue only. Donations tracked via `donation_referrals` (record, not hold).
7. **One module slice per session.** A slice = end-to-end vertical = (existing schema or `[fwd]` cluster table create) + RLS + admin route + public route + happy-path test + 1 RLS negative test. Schema beyond the v2 freeze requires an ADR before code. _(Revised from "one table per PR" on 28 May 2026 post-v2-freeze.)_
8. **No backwards-compat shims for code that has not shipped.** Refactor freely until users see it.
9. **Accessibility floor — WCAG 2.1 AA.** `eslint-plugin-jsx-a11y` errors block merge. Playwright runs `axe-core`. Color contrast 4.5:1 minimum. Every public route keyboard-navigable.
10. **PII is column-level.** `phone`, `email`, `full_address`, `precise_geo`, `aadhaar_last4`, `pan_last4`, `bank_account_last4`, `dob` are PII. Encrypt `aadhaar_*` / `pan_*` / `bank_*` with pgsodium. RLS limits visibility to owner + verified editorial. Logs and exports redact PII by default. Editorial reads through `<table>_safe` views (`security_invoker = true`) that wrap each PII column in `redact_<type>(raw)` (`IMMUTABLE PARALLEL SAFE`). Canonical example: `redact_email()` + `locality_digest_subscribers_safe`.
11. **Persona-aware UX.** Every new route declares the personas it serves via an exported `personas: Persona[]`. CTAs render per the viewer's active personas (Smart Visibility via `apps/web/lib/cta/registry.ts`). No empty state ships without persona-shaped coaching copy.
12. **Help anchors on novel terms.** Every novel platform term renders inside a `<HelpAnchor slug="…">` from `packages/ui`. Each anchor has a published help article. CI fails on missing articles. _(**Pilot: deferred 31 May 2026** — `<HelpAnchor>` is disabled and the CI article-coverage check is a **warning, not a blocker** until post-pilot / 1k MAU, mirroring the i18n postponement. See [docs/pending-decisions.md](docs/pending-decisions.md).)_

## i18n — postponed

`SUPPORTED_LOCALES = ['en']`. No new message catalogs. No `*_i18n` sidecars. English literals in JSX OK. CI i18n governance check is a warning, not a blocker. Revisit at Phase 4 or 1k MAU. Full decision: [docs/i18n-postponed.md](docs/i18n-postponed.md).

## Toolchain

- **pnpm only.** Never `npm install` or `yarn`. `pnpm-lock.yaml` is source of truth.
- **Before PR**: `pnpm lint && pnpm format && pnpm typecheck`.
- **DB workflow**: `pnpm db:generate` → `pnpm db:migrate` → `pnpm db:seed` (idempotent).
- **Don't run `pnpm dev` from Bash** — use the `preview_*` tools.
- **Long-running commands → `run_in_background`.** Bash times out at 2 min by default. Don't bump `timeout` to 10 min and block the session.

## Architecture boundaries

- **`apps/web`** — Next.js routes / pages. No domain primitives, no direct DB.
- **`packages/ui`** — shared dumb components incl. `<HelpAnchor>`. No data fetching.
- **`packages/db`** — Drizzle schemas, migrations, seeds, DB client.
- **`packages/validators`** — Zod schemas shared client/server.
- **`packages/ai`** — every Claude / LLM call. Direct SDK imports outside this package are banned.
- **`packages/analytics`** — PostHog wrapper (`useTrack()`, `track()`). No raw `posthog.capture()` in components.
- **`packages/pdf`** — React-PDF helpers (offer letters, certificates).
- **`packages/i18n`** — locale routing helpers. Frozen to `en` for now.
- **`packages/config`** — shared eslint/tsconfig base.

## Defaults

- **Routes**: locale-prefixed (`/[locale]/...`) — kept even with `en`-only.
- **Components**: Server Components by default; client only when interactive.
- **State**: RSC + `fetch` + `revalidateTag`. Client state only when needed.
- **Mutations**: Server Actions; client uses `useTransition` for optimistic updates.
- **Public reads as JSON**: Route Handlers under `/api/`. Route Handlers must not perform writes.
- **Forms**: React Hook Form + Zod, server actions on submit.
- **Loading & error**: every route segment under `app/[locale]/**` ships `loading.tsx` and `error.tsx`.
- **Icons**: `lucide-react` only.
- **Images**: `next/image` only. Public assets via Supabase Storage; private via signed URLs.
- **Animation**: `tailwindcss-animate` + native View Transitions API. `motion-one` only when spring physics needed. **No Framer Motion.**
- **No inline styles.** Tailwind classes only.
- **Mobile-first**: min 360px; tap targets ≥ 44×44; sticky bottom action bar; no `hidden md:block` to drop content.
- **Comments**: default none. Only when the _why_ is non-obvious.

## Cross-cutting infra (links)

- **Storage buckets** (5) — see [docs/foundations/media-storage.md](docs/foundations/media-storage.md)
- **Observability** (PostHog + `audit_log` + `ai_interactions`) — see [docs/foundations/audit-analytics.md](docs/foundations/audit-analytics.md)
- **AI usage** (Opus 4.7 reasoning / Haiku 4.5 high-volume) — see [docs/foundations/ai-gateway.md](docs/foundations/ai-gateway.md)
- **Payments** (Razorpay; non-custody for donations) — see [docs/foundations/payments-non-custody.md](docs/foundations/payments-non-custody.md)
- **Notifications** (Resend / MSG91 / in-app) — see [docs/foundations/notifications.md](docs/foundations/notifications.md)
- **Search** (Postgres FTS + pgvector) — see [docs/foundations/search.md](docs/foundations/search.md)
- **Content traits** (shared 17-column header + `entity_status` + polymorphic accessories — the contract every unit table follows) — see [docs/foundations/content-traits.md](docs/foundations/content-traits.md)
- **Identity & roles** (personas / badges / council seats / unit_admin roles) — see [docs/foundations/identity-roles.md](docs/foundations/identity-roles.md)
- **Help system** (`<HelpAnchor>`, `help_articles`, feature_requests) — see [docs/help-system.md](docs/help-system.md)
- **Saathi role model** (3-axis Seasoning / Mandate / Function) — see [docs/saathi-hierarchy.md](docs/saathi-hierarchy.md)

## Tests

- **Unit**: Vitest, co-located `*.test.ts`.
- **Integration / E2E**: Playwright on public routes.
- **A11y**: `axe-core` in Playwright; violations fail.
- **RLS**: `pgtap` or TS-level. Every forbidden operation has a negative test.
- **CTA Engine**: snapshot test the `(persona × entity) → CTAs[]` map.

## Migrations & schema parity

- Schema changes via Drizzle + `supabase/migrations/`. Never via Supabase dashboard.
- Every migration ships its RLS update in the same commit.
- Apply with `supabase db push --linked` against Test, then re-link Live.
- `pnpm db:diff` compares Test vs Live `information_schema`.
- **Supabase MCP is bound to a different org — do NOT use it for SevaPremi.** CLI only for live.
- DB v2 is **frozen** until 2027-05. Beyond-freeze schema needs an ADR.

## Seeding

- All seeds **idempotent** — `ON CONFLICT (slug | external_id) DO NOTHING`.
- Source of truth: `packages/db/src/seed/*.ts`.
- Manifest after every run: `packages/db/src/seed/.executed/<seed>.<env>.<git-sha>.json`.
- **Test DB**: free to seed. **Live DB**: human approval, gated by `LIVE_SEED_CONFIRM=YES_<YYYY-MM-DD>`.

## Pull requests

PR title: `[P3.x/<unit>] <slice-name>`. Body links the unit doc, lists tables touched, screenshots admin + public, one-line RLS note. Personas, Observability, Help sections per the slice.

### PR cadence

- **One PR per logical chunk**, not per commit. Keep pushing to the same branch.
- `[skip ci]` skips guardrails on the push (typos, comment edits, README tweaks).
- Docs-only PRs skip baseline checks automatically.
- Playwright + Lighthouse are `workflow_dispatch`-only.
- Concurrency cancels stale runs on the same branch.
- **Vercel preview deploys are off by default** (`apps/web/vercel.json` carries an `ignoreCommand`). Merge to `main` is the only auto-deploy.

## Planning

- Every non-trivial change starts with a plan file under `C:\Users\ajay\.claude\plans\` (or repo-local `.claude/plans/`).
- Plans are reviewed by the human before code is written.

## Pending decisions

Open architectural decisions live in [docs/pending-decisions.md](docs/pending-decisions.md). **Don't add a feature whose backend is in that file without checking the default and revisit trigger.** When you make a decision, move the entry to `docs/adr/NNN-<title>.md` with the rationale.
