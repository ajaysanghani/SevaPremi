# CoCreation Hubs — institutional on-ramp (Seva Clubs v1, renamed)

## Purpose

A **SevaPremi CoCreation Hub** is a standing team inside an organization
(college, company, NGO, community body, government department…) that adopts
local problems and runs them through the core loop — research → Solution
Blueprints → Action Circles → measured impact → stories. It is the
institutional on-ramp into SevaPremi and a future membership channel (P5).

Positioning: **Community Innovation Platform** — capability building, not
occasional volunteering; never donation/charity-flavoured copy.

Lineage: P4.0 Track F reserved this as "Seva Clubs" (colleges + corporates).
The 12 Jul 2026 founder spec renamed it **CoCreation Hub** and broadened the
audience to 13 org types. Plan: [`.claude/plans/p4.6-cocreation-hub.md`](../../.claude/plans/p4.6-cocreation-hub.md).

## Personas served & primary CTA

- Leader / Connector (org-side champion) → "Start a CoCreation Hub"
- Expert (faculty, professionals) → "Book an Orientation Session"
- Route exports `personas: ['leader', 'connector', 'expert']`

## Public surface

- `/cocreation-hub` — landing: what/who/how, 10 Working Circle cards,
  structure, cadence, illustrative example (no real institution named —
  founder decision 12 Jul 2026), benefits, ecosystem, FAQ (FAQPage JSON-LD),
  apply section.
- Apply = structured form (Slice B) writing to `hub_interest_signals` via the
  `submitHubInterest` server action; WhatsApp (`waContactUrl`) + mailto to
  `team@sevapremi.com` remain as talk-first alternates; orientation =
  prefilled wa.me (no calendar vendor — founder decision).
- Inbound links: footer "Take Action" column (first link); `units` chips on
  7 stakeholder one-pagers (college, business, csr, ngo, government, rwa,
  student); banners on `/be-a-sevapremi` and `/be-a-seva-mentor`.

## Admin surface

- `/admin/cocreation-hub` — editorial-gated (`rpc('is_editorial')`) review
  queue, newest first with org-type filter pills. The list reads the
  `hub_interest_signals_safe` view (phone/email redacted, hard rule 10); a
  per-row "Reveal contact" step is the only raw-table read. Read-only;
  follow-up happens on WhatsApp/email.

## Tables

- **`hub_interest_signals`** (Slice B, [ADR 021](../adr/021-hub-interest-signals.md)) —
  lead capture mirroring `saathi_interest_signals`: insert-public /
  select-editorial RLS, no UPDATE/DELETE, consent CHECK. Migration
  `20260712000010`; Drizzle `packages/db/src/schema/cocreation.ts`; Zod
  `hubInterestSignalSchema`; parity + RLS negative tests in
  `packages/db/src/__tests__/`.
- Hub _structure_ (hubs as entities) is deliberately undecided: Format
  engine (P3.11) vs Community Groups umbrella — future ADR after v1 signal
  (see p4.0 plan §9).

## Analytics

- `cocreation_landing_viewed`, `cocreation_cta_clicked` (cta_id ×
  cta_position), `cocreation_faq_opened`, `cocreation_interest_submitted`
  (org_type × source) — via `@sevapremi/analytics`.

## Glossary backlog (HelpAnchor pilot-deferred)

When `<HelpAnchor>` re-enables post-pilot, these terms need articles:
**CoCreation Hub**, **Working Circle**, **Hub Coordinator**, **Circle Lead**.
