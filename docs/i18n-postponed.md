# i18n — Postponed

**Decision date:** 28 May 2026
**Decided by:** Ajay (founder)
**Status:** Locked. Revisit at Phase 4 or 1k MAU, whichever later.

## What's frozen

- `SUPPORTED_LOCALES = ['en']` in `packages/i18n/src/index.ts`. No `hi` or other locales.
- No new message catalog entries required. Existing `t()` calls stay; we do not refactor them.
- No `*_i18n` sidecar tables. UGC stored as plain text on the original column.
- Hard rule 11's "no hard-coded English in JSX" is **dropped for this phase**. English literals are fine in new JSX.
- CI i18n governance check is a **warning, not a blocker**, until i18n re-opens.
- Bhashini voice intake (referenced in [pending-decisions.md](./pending-decisions.md)) is **deferred** with this decision.

## What we keep wired

- `[locale]/` URL prefix and `next-intl` middleware stay in place. Surgical rip-out is medium effort; not worth it now.
- All routes still resolve under `/en/...` (with locale-prefix `as-needed`, bare paths also work).
- Hard rule 4 (SEO first-class) keeps `og:locale: en_IN` + canonical + sitemap. `og:locale:alternate` simply omitted while there's no alternate.

## Exception — hand-written Hindi pages (P4.21, 15 Sep 2026)

The freeze stays; a small number of **editorial pages written directly in Hindi** are allowed without a `hi` locale.

- Registered in `apps/web/lib/page-language.ts` as EN/HI pairs (today: `/smart-human`↔`/smart-manav`, `/pledge`↔`/pratigya`). Both twins serve under the `en` locale, un-prefixed.
- The Hindi page sets `lang="hi"` on its own `<article>`; `<html lang>` stays `en` (known limitation until a real `hi` locale ships).
- SEO for registered pairs only: hreflang `en-IN` / `hi-IN` / `x-default` in metadata and sitemap, `og:locale` `hi_IN` with `en_IN` as alternate. Every other route keeps `en-IN` only (hard rule 4).
- Noto Sans Devanagari via `next/font`, loaded only by the Hindi pages.
- No message catalogs, no `t()`, no UGC translation — copy is hand-written in the route's `content.ts`.
- When the `hi` locale ships, delete the registry and move these pages onto it. Module doc: [community/pocket-superpower.md](community/pocket-superpower.md).

## What we lose (deliberately)

- Hindi UI (was already paper-only — no translations existed).
- Locality-language UI (Marathi, Tamil, Kannada, etc. — all paper-only).
- Voice intake in Indian languages (Bhashini).
- Translated help articles.

## Why postpone

- The platform has 18+ modules to ship rapidly. i18n adds ~30% friction on every component touch (message catalogs, `t()` ceremony, sidecar UGC tables).
- No paying user has asked for non-English UI yet.
- Translation quality matters more than scaffolding presence. A bad Hindi translation hurts trust more than English-only.
- One-shot i18n later (with proper Bhashini integration + verified translations) is cheaper than per-feature i18n now.

## Revisit triggers

Any one of:

1. We reach 1,000 monthly active users.
2. A pilot locality (Auroville / Tiru / Patdi / etc.) reports > 25% of attempted users dropping at language barrier.
3. A council member (especially NRI Council, post-launch) makes Hindi a Phase-condition.
4. Phase 4 of the roadmap begins.

## Phase 4 i18n plan (skeleton — not yet a plan)

- Add `hi-IN` first (largest pilot language need).
- Adopt Bhashini for UGC translation (per pending-decisions).
- Re-introduce `*_i18n` sidecar tables for UGC.
- Re-enable hard rule 11 i18n parts.
- Translate top 50 help articles + persona-picker + welcome flow first.
- Per-locality additions (Tamil, Marathi, Kannada) follow demand.

## Related

- [pending-decisions.md](./pending-decisions.md) entry on Bhashini translate
- [foundations/identity-roles.md](./foundations/identity-roles.md) — `profile_language` column stays; just unused for now
