# Pocket Superpower + 10-Person Pledge

## Purpose

A free talk on phone habits ("Is the phone yours, or are you the phone's?"), published as **readable web pages in English, Hindi, Marathi and Gujarati** for adults, 18 and above (since P4.23; the printed deck is still pitched at 12-to-21-year-olds and their parents), plus the **10-Person Pledge** that slide 27 of the printed deck points to. The pages are the shareable, searchable, screen-reader-friendly form of a PowerPoint deck that presenters use in schools and societies.

## Status

**Live 15 Sep 2026** (P4.21, PR [#230](https://github.com/ajaysanghani/sevapremi/pull/230) + `[deploy] 5d530e2`). Plan: [`.claude/plans/p4.21-pocket-superpower-deck-pages.md`](../../.claude/plans/p4.21-pocket-superpower-deck-pages.md) (§3S is the current design). Owed: WhatsApp preview-card check on a real phone for all four URLs; a clean isolated Lighthouse pass (numbers from this session were contaminated by concurrent background load — see the plan's §4).

## Routes

| Route           | Language | What                                                                                   |
| --------------- | -------- | -------------------------------------------------------------------------------------- |
| `/smart-human`  | English  | All 31 slides + web-only extension slides 32–44, sticky contents, share row + QR       |
| `/smart-manav`  | Hindi    | Same, from the Hindi deck                                                              |
| `/pledge`       | English  | The pledge — the URL printed on slide 27 of **both** decks, so it links to Hindi first |
| `/pratigya`     | Hindi    | The pledge in Hindi                                                                    |
| `/smart-manoos` | Marathi  | Web-only translation of `/smart-human` (no Marathi deck)                               |
| `/pratidnya`    | Marathi  | The pledge in Marathi                                                                  |
| `/smart-manas`  | Gujarati | Web-only translation of `/smart-human` (no Gujarati deck)                              |
| `/pratigna`     | Gujarati | The pledge in Gujarati                                                                 |

**Language groups, not pairs.** `apps/web/lib/page-language.ts` registers one English original per group with its `hi` / `mr` / `gu` translations. From that one registry: every page shows a 4-way language switcher (each language named in its own script, current one marked), hreflang lists `en-IN` / `hi-IN` / `mr-IN` / `gu-IN` / `x-default` (metadata **and** sitemap), `og:locale` + `alternateLocale`, JSON-LD `workTranslation` / `translationOfWork`, and the footer strip's language. Adding a language = one registry entry + content files.

Non-English languages are **page languages, not locales**: `<article lang="hi|mr|gu">`, `<html lang>` stays `en`. Fonts via `next/font` on those pages only — Noto Sans Devanagari (Hindi + Marathi, `components/decks/devanagari-font.ts`), Noto Sans Gujarati (`gujarati-font.ts`). All eight routes are exempt from the metering wall (`lib/meter/config.ts`; the test derives the list from the registry).

**Marathi and Gujarati have no source deck.** They are web-only translations of the English `content.ts` (`source: { kind: 'translation' }`), in spoken rather than literary register, with प्रतिज्ञा / પ્રતિજ્ઞા kept at full weight. The hero says so, the English `og.png` is reused, and only `qr.png` is generated for them (`node scripts/decks/optimize.mjs --web-only`, no PowerPoint needed). The parity test pins them to English: same section kinds/order/shape, every digit-written number identical, same helpline numbers, no helpline hours.

**18+ since P4.23 (Sep 2026).** The web pages are for adults, 18 and above; under-18s are sent to `/kids-zero-mobile-phone` by an `ageNotice` under the hero (`DeckPage.ageNotice`, all four languages). **Deliberate divergence from the .pptx:** slide 1's `audience` line on the pages reads "For adults, 18 and above…", while both printed decks still say 12-to-21. The parity test only checks slide titles and source lines, so this is allowed; do not "fix" it back on the next deck refresh. The one exception is the social preview: `public/decks/pocket-superpower/{en,hi}/og.png` is rendered from slide 1, so its audience line must carry the 18+ wording too (re-apply after every `pnpm decks:build`, or update the deck's slide 1).

**Extension slides 32–44** (web-only, `extension: true`, not in the .pptx): 32 For adults 18+ · 33 Scams · 34 Games built so you don't sleep · 35 Ads and your feed · 36 The campaign is bigger than you · 37 The friend who upgraded · 38 Paying for 100%, using 5% · 39 The real cost · 40 Joint family of ten · 41 8 things your phone can silently take away · 42 730 hours · 43 Five-question check before the next phone · 44 Smart Human → Smart Village. **Renumbered in P4.25 (Sep 2026):** 41 (losses, `rows`) and 42 (730 hours, `stats`) were inserted, so the five-question check moved from `#slide-41` to `#slide-43` and the ladder from `#slide-42` to `#slide-44`. On 41 and 42, Money (what goes out) and Income (what never comes in) stay separate words in every language, and the 730-hour arithmetic is labelled illustrative. Every named game, app, sponsorship and law claim on 33, 34 and 36, and the sleep and attention sources on 41, was checked with a web search and cited in that slide's `sources` line ("checked Sep 2026"); anything that could not be verified was dropped. Re-check them when you touch those slides: games change their mechanics (Clash Royale dropped chest timers in 2025, which is why it isn't named). Extension slides may carry one in-app `link` (32 → Kids Zero Mobile Phone, 33 → the `digital-fraud-shield` Solution Blueprint).

**Nothing is downloadable.** The source `.pptx` files live outside `public/`; `public/decks/pocket-superpower/{en,hi}/` holds only `og.png` + `qr.png` (test-enforced).

## Where things live

- **Source decks:** `content/decks/pocket-superpower/{en,hi}/deck.pptx` (+ `extracted.json`, generated)
- **Page copy:** `apps/web/app/[locale]/smart-human/content.ts`, `smart-manav/content.ts`, `smart-manoos/content.ts`, `smart-manas/content.ts` — one typed `DeckSection` per slide (`apps/web/lib/decks/schema.ts`). The pledge pages (`pledge`, `pratigya`, `pratidnya`, `pratigna`) reuse their deck's slide-27 section, so the wording cannot drift.
- **Rendering:** `apps/web/components/decks/` — Server Components; client islands only for analytics + WhatsApp/copy controls.
- **Pipeline:** `pnpm decks:build` (Windows + PowerPoint) → `scripts/decks/build.ps1` (renders slide 1) → `optimize.mjs` (`og.png` 1200×630, `qr.png`, 15 MB source guard, deletes anything else in the public folder) → `extract.mjs` (zero-dependency OOXML text extraction → `extracted.json`).

## Content refresh workflow

1. Drop the new decks at `content/decks/pocket-superpower/{en,hi}/deck.pptx`.
2. `pnpm decks:build`; check the size table.
3. `git diff content/decks/` — the `extracted.json` diff is the change list.
4. Apply changes to both `content.ts` files: numbers and sources **verbatim**. Leave out presenter-only material (speaker notes, "Worth sharing? Pass it on.", slide 20's "add a local example" note) and never state helpline hours on the page.
5. If a slide is added/removed/reshaped, update section kinds and TOC chapters in **all four** languages.
   5a. Any change to `smart-human/content.ts` must be translated into `smart-manoos` and `smart-manas` in the same PR — the parity test fails on a shape or number mismatch.
6. Open `public/decks/pocket-superpower/hi/og.png` and confirm Devanagari glyphs are intact.
7. `pnpm --filter @sevapremi/web test` (the parity test runs `extract.mjs` against the real `.pptx`), typecheck, lint.

The conversion cannot move to Linux CI without installing a Devanagari font — the decks embed none.

## Pledge v1 — no database (decision)

"Take the pledge" opens WhatsApp to SevaPremi's line (`waContactUrl()`), prefilled with the pledge and name / class-hostel-street blanks in the page's language; a human counts. "Invite your nine" is a WhatsApp share-to-anyone of the pledge URL (`?ref=pledge_invite`), plus copy-link (`?ref=copy`).

**ADR trigger:** a DB-backed signup + ten-person activation counter needs an ADR first (DB v2 schema freeze until 2027-05), with RLS + negative tests in the same PR and name / class-hostel-street treated under the PII column rules (CLAUDE.md hard rules 1, 7, 10). Revisit when WhatsApp pledge volume is too high to count by hand. P4.19 (`/digital-balance`) defines its own pledge — decide then whether the two merge.

## Analytics (PostHog via `useTrack()`, full BaseEventProps)

| Event                | Extra props                                                                              | Where        |
| -------------------- | ---------------------------------------------------------------------------------------- | ------------ |
| `deck_page_viewed`   | `ref` (`whatsapp`/`copy`/`qr`/`pledge_invite`/`other`/null), `referrer`, `page_language` | deck pages   |
| `deck_share_clicked` | `channel` (`whatsapp`/`copy`)                                                            | deck pages   |
| `pledge_page_viewed` | `ref`, `referrer`, `page_language`                                                       | pledge pages |
| `pledge_cta_clicked` | `cta` (`take_pledge`/`invite_nine`/`copy`)                                               | pledge pages |

`entity_type` is `deck_page` / `pledge_page`, `entity_id` the slug, `stage` `awareness`. The QR encodes `?ref=qr`; canonicals never carry `?ref`.

## Personas served

`sevapremi`, `leader`, `influencer`, `connector` — share the talk, run it in a class or society, gather a ten.

## Tables

None.

## Related

- P4.19 Digital Balance program — [`.claude/plans/p4.19-digital-balance-program.md`](../../.claude/plans/p4.19-digital-balance-program.md); `/digital-balance/get-help` should cross-link slide 28's helplines once it ships (TODOs on both sides).
- [crisis.md](crisis.md) — helpline editorial pattern.
