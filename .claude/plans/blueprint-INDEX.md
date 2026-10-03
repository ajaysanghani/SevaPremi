# SevaPremi National-Scale Blueprint v2.1 — Index

> 11 chapters + 1 wakeup file. Total ~17,990 words. Saved 2026-04-27.

This blueprint frames SevaPremi as a wholesome, massively scalable
national asset — part platform, part movement, part media house,
part marketplace, part learning institution — built apolitical,
religion-neutral, blame-free, anti-MLM, non-custody, generations-
first.

## How to read this

| If you have…                 | Read in this order                                                    |
| ---------------------------- | --------------------------------------------------------------------- |
| 5 minutes                    | Ch 00 only.                                                           |
| 20 minutes (founder review)  | Ch 99 wakeup → Ch 00 → Ch 01 §4 (Charter prose) → Ch 09 §5 (funding). |
| 60 minutes (investor brief)  | Ch 00 → Ch 01 → Ch 09 → Ch 10. Skim Ch 02 schema + Ch 07 commerce.    |
| 120 minutes (team alignment) | Ch 00 → Ch 03 → Ch 04 → Ch 06 → Ch 08, then the rest.                 |
| Full read                    | 00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 99.            |

## Chapters

| #   | File                                                                                                          | One-line                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 00  | [Executive Summary](blueprint-00-executive-summary.md)                                                        | Wedge / moat / threats / Theory of Change / what ships in P1.9                              |
| 01  | [Foundation, Charter, Wisdom Compass charter](blueprint-01-foundation-charter-wisdom-compass.md)              | Section 8 + Pvt Ltd hybrid; publishable Charter; Sunset Trust; Compass charter              |
| 02  | [Engine Room](blueprint-02-engine-room.md)                                                                    | Schema deltas by phase; AI surfaces; Compass tech; cost ceiling; starter corpus             |
| 03  | [Bloom-Anywhere — Saathis, Stewards, Kendras](blueprint-03-bloom-anywhere-saathis-stewards.md)                | Cohort-of-10 model; merit ladder; Distributed Ownership Day-1                               |
| 04  | [Capacity — Academy, Mediation, Care](blueprint-04-capacity-academy-mediation-care.md)                        | Six-dimension Academy; board games; Reformed-Actor pathway; Outcome Verifier; Saathi Care   |
| 05  | [Mobilization — SevaThons, Awards, Crisis](blueprint-05-mobilization-sevathons-awards-crisis.md)              | Mini + Major SevaThons; webinars; Awards (P2.5+); Crisis Mode; Annual Summit Year 2         |
| 06  | [Voice — Media House, Slow News, 2030 Succession](blueprint-06-voice-media-house-slow-news.md)                | Slow News + 2 exceptions; multi-platform automation; festival calendar; succession protocol |
| 07  | [Commerce — Vastra, Digest, Marketplace, Patrons, Grants](blueprint-07-commerce-vastra-digest-marketplace.md) | P1.9 Vastra wedge; Locality Digest tiers; Patron Think Tank; Year-1 grants list             |
| 08  | [Mission Action Circles + Government (P-P-N-C)](blueprint-08-mission-action-circles-government.md)            | Public + Private + NGO + Community model; gov caps 20/25; org-level firewall                |
| 09  | [Phasing, Team, Funding, Sensitivity](blueprint-09-phasing-team-funding-sensitivity.md)                       | Phase gates P1.9 → P5; first 90 days; 5–7 hires; Year 1/3 milestones; sensitivity table     |
| 10  | [Risks, Anti-MLM, Anti-list, Decisions](blueprint-10-risks-anti-mlm-anti-list-decisions.md)                   | Top 12 risks; anti-MLM rule + worked example; 12 features we won't build; 15 decisions      |
| 99  | [Wakeup file](blueprint-99-wakeup.md)                                                                         | Overnight-run notes: assumed defaults, where to push back, what's next                      |

## The 15 decisions

Consolidated in **Ch 10 §4** with tags `decide-now` (8) /
`before-P2` (5) / `before-public-launch` (2). The wakeup file
(Ch 99) lists which default I assumed for each and where to edit
if you disagree.

## Cross-references back into the repo

- Charter prose (Ch 01 §4) → ships at `apps/web/app/[locale]/charter/page.tsx`
- Schema deltas (Ch 02 §1) → drive new migrations in `supabase/migrations/`
- AI surfaces (Ch 02 §2) → all routed through `packages/ai`
- Wisdom Compass tech (Ch 02 §3) → `packages/ai/src/compass/`
- Vastra (Ch 07 §1) → new tables `vastra_slogans`, `vastra_skus`, `vastra_orders`
- P-P-N-C (Ch 08) → new tables `pp_n_c_stakeholder_participation`, `government_participation_caps_log`
- Hard rules (CLAUDE.md) and `docs/architecture-three-layer.md` are the operating-rule spine; nothing in the blueprint overrides them.

## Phase plan filenames the blueprint implies

Existing: `p0-safety-net.md`, `p1-posts-and-problems.md`,
`p1.5-stakeholders.md`, `p1.5.1-and-p1.6-roadmap.md`,
`p1.7-onboarding-and-help.md`, `p1.7.0-help-articles-schema.md`,
`p1.8-locality-pulse.md`, `p2.0-reactions-and-inspiration-and-idea.md`,
`p2.5-solution-templates.md`, `p3.0-mission-circles.md`.

Implied new (from Ch 10 §5): `p1.9-wedge-vastra-elders-pulse-charter.md`,
`p4.0-stories-summit-no-ai-day.md`, `p5.0-ai-pattern-surfacing.md`.
