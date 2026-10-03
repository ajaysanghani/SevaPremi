# Stories

## Purpose

Capture and surface **success, failure, and interim stories** from missions and problems. Stories are the proof layer for trust — they show the system actually solves things (or honestly says when it didn't). Used in investor narratives, replication recommendations, and learning corpora.

## Status

**Shipped (P1).** Polish in P3.3.

## Personas served & primary CTA

- Concerned Citizen → "Read what worked"
- Researcher / Journalist → "Browse retrospectives"
- Changeleader → "Submit a mid-mission interim story"
- Editorial → "Capture story on close"
- Operating team → `/admin/stories` for moderation + featuring

## Public surface

- `/stories` — listing (filters: kind, locality, mission, category)
- `/stories/[slug]` — story detail with impact metrics, photos, related mission
- `/stories/submit` — submit an interim story (mid-mission)

## Admin surface

- `/admin/stories` (roles: `unit_admin_stories`, `super_admin`, `editorial`)
- Tabs: Published · Drafts · Submitted · Featured

## Tables (v2 cluster 4)

- `stories`, `story_impact_metrics`, `problem_retrospectives` (auto-prompt at 90d stalled)
- See [db-v2/tables.md](../db-v2/tables.md)

## Story kinds

- **Success** — outcome achieved; impact measured
- **Failure** — abandoned or did not achieve; lessons captured
- **Interim** — mid-mission update with measurable progress
- **Retrospective** — auto-prompted at 90d stalled; editorial reviews

## SEO

Per hard rule 4: canonical, JSON-LD `Article`, hreflang, dynamic OG via `/api/og/story/<slug>`.

## Key journeys

- C5 (capture story), G1 (read stories), G2 (browse retrospectives) — see [journeys.md](../journeys.md)

## P3.3 polish slice scope

- [ ] Visual distinction success vs failure vs interim
- [ ] Mid-mission interim prompt (in mission detail page)
- [ ] Listing filters polish
- [ ] Investor diary auto-feed (top success stories of the week)
- [ ] Help articles: `/help/story`, `/help/submit-interim-story`
