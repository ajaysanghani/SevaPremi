# SevaPremi Lite — 3-part plan

_Created 03 Oct 2026 IST. Repo: `ajaysanghani/sevapremi-lite` (private). Source snapshot: `ajaysanghani/sevapremi` @ 8237eec, imported with fresh history (no old commits)._

Remotes: `origin` = this repo. `old` = original repo, **fetch-only** (push disabled). Bring a file back later with `git fetch old && git checkout old/main -- <path>`.

## Principles

- **No database, no auth, no payments, no AI at runtime.** No server secrets in any environment.
- **Fewer pages, links intact.** Every URL that exists today either renders a kept page, a concept page, or permanently redirects (308) to the closest one. No 404s for real old URLs.
- **SEO intact:** canonical (via `apps/web/lib/seo/canonical.ts`), hreflang for the 4-language Smart Human group, JSON-LD, sitemap, robots, `llms.txt`, OG images.
- **Analytics intact:** `packages/analytics` (PostHog) stays; existing events keep firing; no-op without keys.
- **Block traffic:** allowlist middleware (unknown/probe paths 404 fast), no writable endpoints, security headers, optional pre-launch lock (`SITE_LOCK=on` → basic auth + `noindex`), Vercel Firewall bot protection + rate limit at launch.

## Page tiers

**Part 1 — priority (ships first)**

- `/smart-human` (EN), `/smart-manav` (HI), `/smart-manoos` (MR), `/smart-manas` (GU) — one hreflang language group
- `/kids-zero-mobile-phone` (+ its OG image, compose-to-WhatsApp, print)
- `/` home (rewritten static, spotlighting the two priority pages), `/about`, `/privacy`, `/terms`, `not-found`

**Part 2 — static brand pages (keep if DB-free, else make static)**

- `/charter`, `/pledge`, `/pratigya`, `/pratidnya`, `/pratigna`
- `/stakeholders`, `/stakeholders/[kind]`
- `/be-a-sevapremi`, `/be-a-sevapremi-saathi`, `/be-a-seva-mentor`
- `/explore`, `/seva-yatra`, `/sneh-milan`, `/samaj-vikas`, `/cocreation-hub`, `/funding`, `/media`, `/whats-new`, `/intro`

**Part 3 — everything else → concept pages + permanent redirects**

- problems, problem-categories, solution-marketplace, solution-blueprints, solution-experts, solution-innovators, experts, solvers, action-circles, local-circles, missions, organizations, members, `u/[username]`, stories, help, localities, categories, tags, trending, locality-digest, membership, sahayog-bazaar, saathi, dashboard, login/join/welcome/reset-password, inspiration, archive, actions, crisis, providers, governance-ish pages
- `/admin/**`, `/auth/**`, `/verify/**`, `/api/**` (except `og` + `health`) → 404 (not redirected)

## Model per part

| Part                                    | Model      | Effort | Why                                                  |
| --------------------------------------- | ---------- | ------ | ---------------------------------------------------- |
| 1 Foundation + priority launch          | Opus 5.5   | high   | security, middleware, SEO wiring — judgment work     |
| 2 Static brand pages                    | Sonnet 5.5 | medium | repetitive page-by-page verification                 |
| 3 Concept pages, redirects, final audit | Opus 5.5   | high   | redirect map, security + SEO audit, launch checklist |

Run each part in a **fresh session** opened in this repo folder.
