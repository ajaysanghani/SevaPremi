# SevaPremi Lite — the 3 prompts

_03 Oct 2026 IST. Run each in a **fresh session opened in this folder**. Founder preference: keep development and testing as lite as possible, no screenshots, fix problems yourself, report only what failed or needs a decision._

| Part | Model      | Effort |
| ---- | ---------- | ------ |
| 1    | Opus 5.5   | high   |
| 2    | Sonnet 5.5 | medium |
| 3    | Opus 5.5   | high   |

## Working style (applies to all parts — also copy into CLAUDE.md in Part 1)

- Lite testing only: `pnpm --filter @sevapremi/web typecheck`, `lint`, `build`, and `scripts/smoke.mjs`. No screenshots, no Lighthouse, no Playwright, no new unit tests. Keep existing tests only for code that still exists; delete tests for removed code.
- Fix errors yourself and re-run until green. Don't ask me to look at anything visual.
- Final report: max 10 lines — what shipped, anything that failed and couldn't be fixed, any decision you need from me.
- pnpm only. Commit in logical chunks, push to origin main. Never touch Vercel, DNS or GitHub settings. The `old` remote is fetch-only reference.

---

## Part 1 — foundation + priority pages (Opus 5.5)

```text
Repo: sevapremi-lite (private copy of SevaPremi, Next.js 15 monorepo, pnpm). Read .claude/plans/lite-plan.md and .claude/plans/lite-prompts.md (Working style section) first. The `old` remote is the original repo: fetch-only reference.

GOAL: a DB-free, secure, SEO-complete site. Priority pages must work perfectly:
/smart-human (EN), /smart-manav (HI), /smart-manoos (MR), /smart-manas (GU) — one hreflang group — and /kids-zero-mobile-phone (OG image, compose-to-WhatsApp, print). Also: a simple static home that spotlights these two (reuse existing components and copy), /about, /privacy, /terms, not-found.

STEPS
1. Rewrite CLAUDE.md short (≤60 lines): no runtime DB/auth/payments/AI, no server secrets; every old public URL renders or redirects; SEO + analytics kept; design system, a11y basics, mobile-first, personas export, Tailwind only, lucide only, next/image; plus the Working style section from lite-prompts.md. Delete .claude/agents, .claude/commands and .claude/hooks entries that reference DB/RLS/migrations/seeds.
2. Remove packages/db, packages/ai, packages/pdf, supabase/, and the Supabase/Razorpay/Anthropic deps. Delete app/auth, app/verify, admin routes, all app/api routes except og and health, and every server action / write path.
3. Replace middleware.ts: no Supabase. Keep locale handling and existing redirects. Allowlist: known routes pass; /admin, /auth, /api/* (except og, health) and probe paths (wp-*, .env, .git, *.php, xmlrpc…) return 404 immediately.
4. Security headers in next.config: poweredByHeader false; HSTS; nosniff; X-Frame-Options DENY + frame-ancestors 'none'; Referrer-Policy strict-origin-when-cross-origin; Permissions-Policy (camera, microphone, geolocation off); CSP allowing only self, the PostHog host, the fonts in use, data:/blob: images. No production browser source maps.
5. Pages on the plan's Part 2 list: keep if they build without the DB, otherwise temporary 307 to home. All Part 3 routes: temporary 307 to home. No real old public URL may 404.
6. SEO: keep lib/seo/canonical.ts, hreflang across the 4 Smart Human pages, JSON-LD, OG images. Sitemap lists only live pages; robots disallows /api; app/llms.txt lists live pages. NEXT_PUBLIC_SITE_URL defaults to https://www.sevapremi.com.
7. Analytics: keep packages/analytics + PostHog and existing events; no-op without keys; no PII.
8. Nav/footer: only live pages.
9. CI: replace .github/workflows with one job — pnpm install, typecheck, lint, build. Delete the rest.
10. Write scripts/smoke.mjs (plain Node, no deps): given a base URL, checks a list of paths for expected status (200 live, 307/308 redirected, 404 blocked) and that 200 HTML pages contain a canonical link and the security headers. Exit non-zero on any failure. Run it against the production server started via the preview tools.
11. Secret check: grep the repo and .next for key patterns (sk-ant, rzp_, eyJhbGci, service_role, postgres://user:pass) → must be none. pnpm audit --prod: fix high/critical.

Done = typecheck + lint + build + smoke all green, pushed to origin main, report ≤10 lines.
```

---

## Part 2 — static brand pages (Sonnet 5.5)

```text
Repo: sevapremi-lite. Read CLAUDE.md and .claude/plans/lite-plan.md. Part 1 is done.

GOAL: make the plan's "Part 2 — static brand pages" live without a database: charter, pledge, pratigya, pratidnya, pratigna, stakeholders, stakeholders/[kind], be-a-sevapremi, be-a-sevapremi-saathi, be-a-seva-mentor, explore, seva-yatra, sneh-milan, samaj-vikas, cocreation-hub, funding, media, whats-new, intro.

For each page:
1. Replace any DB read with static content from existing content.ts files or seed data on the old remote (git show old/main:packages/db/src/seed/<file>.ts). generateStaticParams for slugs.
2. Links to dynamic features point to /coming-soon/<feature> — never to a dead route.
3. Keep personas export, metadata + canonical, JSON-LD, existing analytics events. Add to sitemap, middleware allowlist, llms.txt, and nav/footer where it appeared before. Remove its temporary 307.
4. If it can't be made static without inventing copy, leave it on its 307 and list it in the report for Part 3.

Add the pages to scripts/smoke.mjs. Done = typecheck + lint + build + smoke green, pushed, report ≤10 lines.
```

---

## Part 3 — concept pages, redirects, launch checklist (Opus 5.5)

```text
Repo: sevapremi-lite. Read CLAUDE.md and .claude/plans/lite-plan.md. Parts 1–2 are done.

GOAL: every remaining old public URL lands somewhere meaningful; final checks; a launch checklist.

1. apps/web/lib/features.ts: one entry per dynamic feature { key, title, summary, personas, status: 'concept' | 'live', oldRoutes[] }. Use the existing /coming-soon/[feature] route as the concept page: what it is, who it's for, and a "Tell me when it opens" CTA via wa.me/919820020753 and mailto:team@sevapremi.com (no forms, no backend). Copy from docs/units, docs/community and existing page metadata — don't invent claims. Indexable, in sitemap, canonical + JSON-LD.
2. Replace every temporary 307 with a permanent 308 to the matching concept page or nearest live page, including dynamic paths (/problems/:slug*, /u/:username, /solution-blueprints/:slug*, …) and the existing legacy redirects. Generate the old route list from `git ls-tree -r --name-only old/main apps/web/app` and add one example path per old public route to scripts/smoke.mjs so smoke proves none 404. /admin, /auth, /verify, /api/* (except og, health) stay 404.
3. docs/reactivation.md: per feature — files to restore from old/main, Supabase tables needed, env vars, and the status flip in lib/features.ts. Keep it to a table.
4. Final checks (no screenshots): typecheck, lint, build, smoke green; secret grep of repo + .next clean; pnpm audit --prod no high/critical; sitemap contains only 200 URLs (verify with smoke); hreflang reciprocal across the 4 Smart Human pages.
5. docs/launch-checklist.md for me, short: new Vercel account → import ajaysanghani/sevapremi-lite → Root Directory apps/web → region bom1 → env vars NEXT_PUBLIC_SITE_URL + PostHog keys → Firewall: Bot Protection on + one rate-limit rule → Deployment Protection on previews → add sevapremi.com + www (TXT verification if the old account still holds it). Note: Hobby plan is non-commercial; Pro before charging.

Done = all green, pushed, report ≤10 lines.
```
