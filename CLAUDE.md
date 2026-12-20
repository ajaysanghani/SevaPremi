# SevaPremi Lite — repo rules for Claude Code

A DB-free, static, secure, SEO-complete version of sevapremi.com. Plan: [.claude/plans/lite-plan.md](.claude/plans/lite-plan.md). `old` remote = original repo, fetch-only (`git checkout old/main -- <path>` to bring a file back).

## Hard rules

1. **No runtime database, auth, payments or AI.** No Supabase, Razorpay, Anthropic or similar SDKs. No server actions, no writable endpoints, no forms that post. Contact = `wa.me` / `mailto:` links. **One exception: Mission to Movement** (`/api/mission/*`, `lib/mission/`) saves its form to Notion and sells one PDF through Razorpay, with plain `fetch` and no SDKs. Nothing else may use those endpoints. See `docs/mission-to-movement.md`.
2. **No server secrets** in code, `.env*` or any environment. Only `NEXT_PUBLIC_SITE_URL` and the PostHog keys exist, plus the Mission to Movement secrets, which live only in the hosting environment variables. This repo is public: never commit the paid Starter Kit PDF or its source (`private/` is git-ignored).
3. **No real old public URL 404s.** Every old URL renders a live page or 308s (`next.config.ts`; dynamic features' old routes and concept pages come from `lib/features.ts`, reactivation steps in `docs/reactivation.md`). `/admin`, `/auth`, `/verify`, `/api/*` (except `og`, `health`, `mission/*`) and scanner probes stay 404.
4. **One route list.** `apps/web/lib/routes.ts` drives the middleware allowlist, `sitemap.xml` and `llms.txt`. A new page goes there, in `scripts/smoke.mjs`, and in nav/footer (`lib/nav/registry.ts`) if it belongs there.
5. **SEO is first-class.** Every public route: canonical via `alternatesFor()` / `canonicalUrl()` in `lib/seo/canonical.ts`, JSON-LD, OG image. Smart Human EN/HI/MR/GU share one hreflang group (`lib/page-language.ts`). Sitemap lists only live, indexable pages.
6. **Security headers** live in `next.config.ts` (CSP, HSTS, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy). Adding a third-party host means editing the CSP deliberately.
7. **Analytics** only through `packages/analytics` (`useTrack()` / PostHog). No-op without keys. Never send PII (names, phones, emails, message text).

## Code defaults

- Next.js 15 App Router, Server Components by default; client components only when interactive.
- Every page exports `personas` (from `@sevapremi/validators`).
- Design system: `@sevapremi/ui` (`buttonVariants`, `Card`, `SectionHeader`, `cn`) and the Tailwind tokens in `tailwind.config.ts`.
- Tailwind classes only — no inline styles. Icons: `lucide-react` only. Images: `next/image` only.
- Mobile-first: works at 360px, tap targets ≥ 44×44, no `hidden md:block` that drops content.
- Accessibility: WCAG 2.1 AA basics — semantic headings, labelled controls, keyboard reachable, 4.5:1 contrast, `eslint-plugin-jsx-a11y` clean.
- English literals in JSX are fine (`SUPPORTED_LOCALES = ['en']`). Routes stay under `app/[locale]/`; `en` is un-prefixed.
- Comments: default none; only when the _why_ is non-obvious.

## Layout

- `apps/web` — routes, components, `lib/` (no DB code).
- `packages/ui` · `packages/validators` (Zod + persona keys) · `packages/analytics` · `packages/i18n` (frozen to `en`) · `packages/config`.

## Toolchain

- **pnpm only.** Never `npm install` or `yarn`.
- Checks: `pnpm --filter @sevapremi/web typecheck`, `pnpm --filter @sevapremi/web lint`, `pnpm build`, then `node scripts/smoke.mjs <base-url>` against the production server.
- Don't run `pnpm dev` / `pnpm start` from Bash — use the preview tools (`.claude/launch.json`).
- Long-running commands → `run_in_background`.
- CI (`.github/workflows/ci.yml`): install, typecheck, lint, build.
- Every push to `main` deploys to production on Vercel (no marker commits, no ignoreCommand).

## Working style

- Lite testing only: `pnpm --filter @sevapremi/web typecheck`, `lint`, `build`, and `scripts/smoke.mjs`. No screenshots, no Lighthouse, no Playwright, no new unit tests. Keep existing tests only for code that still exists; delete tests for removed code.
- Fix errors yourself and re-run until green. Don't ask me to look at anything visual.
- Final report: max 10 lines — what shipped, anything that failed and couldn't be fixed, any decision you need from me.
- pnpm only. Commit in logical chunks, push to origin main. Never touch Vercel, DNS or GitHub settings. The `old` remote is fetch-only reference.
