# SevaCategory + SevaTags — Listing & Detail Pages

## Purpose

The two-axis taxonomy gets its own first-class navigation: **category pages** (curated, hierarchical) and **tag pages** (open keywords). Each `/categories/<slug>` and `/tags/<slug>` is a discoverable hub showing the related problems, missions, stakeholders, and stories.

## Status

**Shipped (P2.10 tag hub, 07 May 2026).** Polish in P3.3 (consolidate the 3-tab × 2-sub-filter editorial pattern; sync category pages to the same shape).

## Personas served & primary CTA

- Concerned Citizen → "Browse <topic>"
- Activist / Volunteer → "Find work in <topic>"
- Expert → "Validate problems in my domain"
- Stakeholder Rep → "See orgs working on <topic>"
- Donor → "Funding opportunities in <topic>"
- Operating team → `/admin/categories` and `/admin/tags`

## Public surface

- `/categories` — top-level category hierarchy
- `/categories/[slug]` — category hub (3 tabs)
- `/tags` — tag cloud / search
- `/tags/[slug]` — tag hub (3 tabs)

## Admin surface

- `/admin/categories` (roles: `unit_admin_taxonomy`, `super_admin`, `editorial`)
- `/admin/tags` — tag normalization + merging

## Tables

See [foundations/taxonomy.md](../foundations/taxonomy.md). No new tables for the listing pages.

## Shipped pattern (P2.10)

3 fixed tabs × 2 sub-filters = 9 levels per tag/category:

- **Tab 1: Problems** (Open / Stalled)
- **Tab 2: Missions** (Active / Closed)
- **Tab 3: People & Orgs** (Experts / Stakeholders)

Editorial copy lives in [apps/web/lib/tag-content.ts](../../apps/web/lib/tag-content.ts).

## SEO

Per hard rule 4: canonical, JSON-LD (`Thing` for categories, `Tag` semantically), hreflang, sitemap entry per category and tag.

## Key journeys

- H1 (locality-similarity recs), H2 (adopt template), G3 (browse glossary) — adjacent to taxonomy navigation.

## P3.3 polish slice scope

- [ ] Mirror P2.10 tag hub layout onto category pages
- [ ] Cross-link tag ↔ category where editorial maps them
- [ ] Sitemap regeneration includes every published category + tag
- [ ] Help articles: `/help/category`, `/help/tag`
