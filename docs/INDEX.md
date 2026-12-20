# SevaPremi Documentation Index

> **Last updated:** 14 Jun 2026
> **Maintainer:** ajay@10xgrowth.com

## 🚀 Start Here

1. **[approach.md](approach.md)** — why SevaPremi exists, at one line
2. **[architecture.md](architecture.md)** — system + three-layer model + four engines
3. **[CLAUDE.md](../CLAUDE.md)** — repo rules (12 hard rules + toolchain + defaults)
4. **[runbook.md](runbook.md)** — ops (read before any infra change)
5. **[pending-decisions.md](pending-decisions.md)** — open architectural decisions

## 📦 Modules — one-page docs per module

Build sequence: **P3.0 Foundations → P3.1 Membership → P3.2 Programs → P3.3 Action → P3.4 Commerce → P3.5 Governance.**

**Live with payments:** [mission-to-movement.md](mission-to-movement.md) covers setup and daily admin for the mission form and the ₹99 Starter Kit.

### Foundations (cross-cutting infra)

| Doc                                                                              | Purpose                                                                                  |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [foundations/identity-roles.md](foundations/identity-roles.md)                   | Auth, profiles, personas, badges, council seats, roles                                   |
| [foundations/geo-localities.md](foundations/geo-localities.md)                   | 9-layer geography + canonical URLs                                                       |
| [foundations/location-classification.md](foundations/location-classification.md) | "What kind of place" — population/economy/terrain/designations + archetype               |
| [foundations/taxonomy.md](foundations/taxonomy.md)                               | Categories + tags                                                                        |
| [foundations/content-traits.md](foundations/content-traits.md)                   | Shared 17-column header + `entity_status` + accessories                                  |
| [foundations/media-storage.md](foundations/media-storage.md)                     | 5 storage buckets + attachments                                                          |
| [foundations/payments-non-custody.md](foundations/payments-non-custody.md)       | Razorpay; donations are referrals, not custody                                           |
| [foundations/notifications.md](foundations/notifications.md)                     | Email (Resend) / WA (MSG91) / in-app                                                     |
| [foundations/audit-analytics.md](foundations/audit-analytics.md)                 | `audit_log` (DB) + PostHog (UI events)                                                   |
| [foundations/ai-gateway.md](foundations/ai-gateway.md)                           | `packages/ai`, `ai_suggestions` queue, model picks                                       |
| [foundations/search.md](foundations/search.md)                                   | Postgres FTS + pgvector; Typesense trigger                                               |
| [foundations/supabase-clients.md](foundations/supabase-clients.md)               | `createClient` vs `createAdminClient`; cookie-forwarding footgun + cookie-less checklist |

### Units (8 revenue units)

| Doc                                                            | Purpose                                                                           |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [units/sevapremi-membership.md](units/sevapremi-membership.md) | ₹365/year paid tier (membership, dashboard, affiliate)                            |
| [units/snehmilan.md](units/snehmilan.md)                       | Local meetups + events                                                            |
| [units/sevayatra.md](units/sevayatra.md)                       | Curated journeys with purpose                                                     |
| [units/samajvikas.md](units/samajvikas.md)                     | Self-development practice formats across localities (reframed from LMS — ADR 013) |
| [units/sevakendra.md](units/sevakendra.md)                     | Hyperlocal dark stores + commerce hubs                                            |
| [units/sevasaathi.md](units/sevasaathi.md)                     | Volunteer pipeline (apply → cert) — partially shipped P2.7.2                      |
| [units/sevamentor.md](units/sevamentor.md)                     | Mentorship layer                                                                  |
| [units/sahayogbazaar.md](units/sahayogbazaar.md)               | Hyperlocal eco-marketplace (custodial; Kendra-fulfilled)                          |

### Community (content + action layer)

| Doc                                                                                | Purpose                                                        |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [community/seva-groups.md](community/seva-groups.md)                               | Local Circles + Action Circles + Community Groups (one hub)    |
| [community/seva-organizations.md](community/seva-organizations.md)                 | NGOs / orgs (claim flow + branches)                            |
| [community/seva-missions.md](community/seva-missions.md)                           | Strategic missions + subprojects (north-star apex)             |
| [community/problems-solutions-stories.md](community/problems-solutions-stories.md) | North-star flow + stage transitions + retrospectives           |
| [community/seva-categories-tags.md](community/seva-categories-tags.md)             | Category & tag listing/detail pages                            |
| [community/stories.md](community/stories.md)                                       | Success / failure / interim stories                            |
| [community/webinars.md](community/webinars.md)                                     | Online events (live + recorded)                                |
| [community/advertisements.md](community/advertisements.md)                         | Admin-managed sponsor slots (no self-serve)                    |
| [community/offline-collaborations.md](community/offline-collaborations.md)         | College / club / institution partnerships + MOUs               |
| [community/cocreation-hubs.md](community/cocreation-hubs.md)                       | CoCreation Hub landing + institutional on-ramp (Seva Clubs v1) |
| [community/crisis.md](community/crisis.md)                                         | Crisis coordination + helplines (editorial-gated)              |
| [community/pocket-superpower.md](community/pocket-superpower.md)                   | Pocket Superpower talk (EN/HI) + 10-Person Pledge pages        |

### Governance (role ladder + 4 councils + super-admin)

| Doc                                                                        | Purpose                                                                                 |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [governance/role-ladder.md](governance/role-ladder.md)                     | Public 7-tier ladder (Saathi → Mentor → Steward → Councils)                             |
| [governance/councils.md](governance/councils.md)                           | State / India / NRI / Global Advisory — governance-only                                 |
| [governance/super-admin.md](governance/super-admin.md)                     | Cross-unit ops cockpit (roles, system config, DPDP)                                     |
| [governance/roles-and-permissions.md](governance/roles-and-permissions.md) | Code-accurate platform-role → capability matrix, grant flow, ownership axis, known gaps |

## 🧊 Database v2 — Schema Freeze Blueprint

Locked 22 May 2026; frozen 12 months. ~131 tables across 23 clusters (~36 create-now + 50+ `[fwd]`).

| Doc                                                    | Purpose                                                 |
| ------------------------------------------------------ | ------------------------------------------------------- |
| [db-v2/overview.md](db-v2/overview.md)                 | Goals, principles, 12-month freeze contract             |
| [db-v2/decisions.md](db-v2/decisions.md)               | 8 structural forks + resolved defaults                  |
| [db-v2/erd.md](db-v2/erd.md)                           | Mermaid ERD by cluster                                  |
| [db-v2/tables.md](db-v2/tables.md)                     | Full per-table catalog (~131 tables)                    |
| [db-v2/migration-map.md](db-v2/migration-map.md)       | Old 43 → new; merged / renamed / dropped                |
| [db-v2/rls-matrix.md](db-v2/rls-matrix.md)             | Per-table CRUD + negative tests to write                |
| [db-v2/storage-r2-map.md](db-v2/storage-r2-map.md)     | Every storage column → bucket / visibility / key        |
| [db-v2/freeze-checklist.md](db-v2/freeze-checklist.md) | Walks 12-month roadmap; proves no migration needed      |
| [db-v2/data-entry-flows.md](db-v2/data-entry-flows.md) | 27 flows: form → payload → tables                       |
| [db-v2/consent-and-dpdp.md](db-v2/consent-and-dpdp.md) | 3-tier consent + `consent_receipts` ledger + DSR rights |
| [db-v2/freeze-review.md](db-v2/freeze-review.md)       | Pre-freeze adversarial red-team (22 May 2026)           |

## 🏛️ Architecture & UX

| Doc                                                  | Purpose                                                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [architecture.md](architecture.md)                   | System overview + three-layer model + four engines                                                      |
| [design-language.md](design-language.md)             | UX north star: principles, type/spacing/colour roles, layout grammar, reject list — per-page merge gate |
| [journeys.md](journeys.md)                           | 11 entry points + ~33 journeys catalogued                                                               |
| [help-system.md](help-system.md)                     | `<HelpAnchor>`, `help_articles`, persona picker, feature_requests                                       |
| [saathi-hierarchy.md](saathi-hierarchy.md)           | 3-axis role model (Seasoning / Mandate / Function) — public face mapped                                 |
| [saathi-skill-tracks.md](saathi-skill-tracks.md)     | Talent pipeline: 6 Fellow tracks (= SwaVikas tracks) × units × hour ladder × Authority Badges           |
| [saathi-100h-portfolio.md](saathi-100h-portfolio.md) | The 100-hour public evidence file: 1·1·1 immersion model + template + worked example                    |
| [i18n-postponed.md](i18n-postponed.md)               | i18n decision: `en` only, revisit at Phase 4 or 1k MAU                                                  |

## 🤔 Decisions

| Doc                                                                                                | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [pending-decisions.md](pending-decisions.md)                                                       | Open decisions + defaults + revisit triggers                                                                                                                                                                                                                                                                                                                                                                                                               |
| [adr/001-location-layers.md](adr/001-location-layers.md)                                           | 9-layer geography                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| [adr/002-locality-canonical-paths.md](adr/002-locality-canonical-paths.md)                         | Hierarchical canonical locality URLs                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [adr/003-crisis-publish-tone-gate-deferred.md](adr/003-crisis-publish-tone-gate-deferred.md)       | Crisis ML tone-gate deferred until Charter Classifier ships                                                                                                                                                                                                                                                                                                                                                                                                |
| [adr/004-location-layers-v2-renames.md](adr/004-location-layers-v2-renames.md)                     | Neighbourhood / Sub-Region / Macro Region renames + OSM bridge                                                                                                                                                                                                                                                                                                                                                                                             |
| [adr/005-planning-regions.md](adr/005-planning-regions.md)                                         | NCR / MMR / planning region sidecar overlay                                                                                                                                                                                                                                                                                                                                                                                                                |
| [adr/006-missions-first-class-entity.md](adr/006-missions-first-class-entity.md)                   | Missions = dedicated table + polymorphic peer of action circles (scoped freeze waiver)                                                                                                                                                                                                                                                                                                                                                                     |
| [adr/007-member-profile-polymorphic-widenings.md](adr/007-member-profile-polymorphic-widenings.md) | Member-profile widenings: `user_follows` += category/swavikas, `comments` += profile (scoped freeze waiver)                                                                                                                                                                                                                                                                                                                                                |
| [adr/008-personalization-signals.md](adr/008-personalization-signals.md)                           | Personalization = composite signal (profile + location + categories + tags); personas → CTA baseline only                                                                                                                                                                                                                                                                                                                                                  |
| [adr/009-hub-pages-taxonomy-metering.md](adr/009-hub-pages-taxonomy-metering.md)                   | Hub-pages Phase 1 DB set: `entity_categories`, member-add taxonomy, FTS, stats/follow-count views, `app_settings` metering (scoped freeze waiver)                                                                                                                                                                                                                                                                                                          |
| [adr/010-definer-views.md](adr/010-definer-views.md)                                               | 8 views deliberately SECURITY DEFINER (aggregate/directory views, no PII columns) — stops future audits re-flagging them                                                                                                                                                                                                                                                                                                                                   |
| [adr/011-sevashop-custodial-commerce.md](adr/011-sevashop-custodial-commerce.md)                   | SevaShop custodial commerce (Kendra fulfilment, COD ledger, delivery) + scoped hard-rule-6 carve-out (Accepted)                                                                                                                                                                                                                                                                                                                                            |
| [adr/012-sevashop-dropship-first.md](adr/012-sevashop-dropship-first.md)                           | SevaShop drop-ship-first: prepaid-only (no COD), SevaPremi collects+settles, Kendra dormant, 3PL delivery — amends ADR 011 (Accepted)                                                                                                                                                                                                                                                                                                                      |
| [adr/013-circle-formats-multi-locality.md](adr/013-circle-formats-multi-locality.md)               | Circle Formats: `circle_formats` catalog + `local_circles.format_id`; Format→Chapter→Session for SevaMilan + SwaVikas; SwaVikas reframed from LMS; free-default pricing provision (Accepted, freeze waiver)                                                                                                                                                                                                                                                |
| [adr/014-solution-blueprints-commerce.md](adr/014-solution-blueprints-commerce.md)                 | Solution Template → Solution Blueprint full rename (UI + DB) + commercialise (free/fixed/PWYW) with 3-way Razorpay Route split (designer/NGO/SevaPremi); extends ADR 011 carve-out to designer+ngo payees; CA gate on money slices (Accepted, freeze waiver)                                                                                                                                                                                               |
| [adr/015-solution-marketplace-freeze-waiver.md](adr/015-solution-marketplace-freeze-waiver.md)     | P3.13 Solution Marketplace umbrella freeze waiver: enumerates 5 new tables (`profile_facets`, `problem_solution_blueprints`, `blueprint_innovators`, `blueprint_collections` + items) + 5 additive cols on `solution_blueprint_details` + `blueprint_sections` 7-enum→open-tree generalize; reuses `entity_type='content'` (no new polymorphic CHECK); resolves the `endorsements.entity_type` + `workflow_state` enum questions (Accepted, freeze waiver) |
| [adr/016-location-hierarchy-v2.md](adr/016-location-hierarchy-v2.md)                               | Location Hierarchy v2: widen `localities.layer` CHECK to 23 values/4 classes, add `census_code`+`is_active`, path-maintenance trigger + GIN index, fixes Drizzle drift (posts.ts v1 shape) + consolidates TS layer enum into `LOCATION_TYPES`; zero new tables (Accepted, freeze waiver)                                                                                                                                                                   |
| [adr/017-profile-places-kind-widen.md](adr/017-profile-places-kind-widen.md)                       | `profile_places.kind` += want_to_transform / aspire_to_visit / volunteer_target — aspirational places for the Purpose & Contribution Profile (Accepted, freeze waiver)                                                                                                                                                                                                                                                                                     |
| [adr/018-profile-facets-purpose-kind.md](adr/018-profile-facets-purpose-kind.md)                   | `profile_facets.facet_kind` += `purpose` — one content facet (never persona-feeding) carrying the 8-section purpose long-tail in `data` jsonb with a per-section visibility map; PII (HR10) excluded via `.strict()` (Accepted, freeze waiver)                                                                                                                                                                                                             |
| [adr/019-member-opportunities.md](adr/019-member-opportunities.md)                                 | `member_opportunities` — new additive table for per-item "opportunities sought" asks (7 seeking kinds, PK profile+kind, privacy-first visibility, active-only public reads, `/members?seeking=` discovery); `sevaleader_availability` verified unshipped/out of scope (Accepted, freeze waiver)                                                                                                                                                            |
| [adr/020-portfolio-items.md](adr/020-portfolio-items.md)                                           | `portfolio_items` — new additive table for self-curated portfolio evidence (7 kinds, own uuid PK so many items per kind, 20-item cap trigger, privacy-first visibility, no status lifecycle, profile-page render only — no directory/search surface); media/uploads deferred to a follow-up ADR (Accepted, freeze waiver)                                                                                                                                  |
| [adr/021-hub-interest-signals.md](adr/021-hub-interest-signals.md)                                 | `hub_interest_signals` — new additive lead-capture table for the CoCreation Hub apply form (13-value org_type CHECK, consent CHECK, payload bounds, insert-public / select-editorial RLS + grants, `hub_interest_signals_safe` redacted view for the editorial list, per-row reveal step); mirrors the saathi_interest_signals idiom (Accepted, freeze waiver)                                                                                             |

## 📋 Operations

| Doc                                                | Purpose                                          |
| -------------------------------------------------- | ------------------------------------------------ |
| [runbook.md](runbook.md)                           | Deploys, seeds, rollback, multi-session, on-call |
| [roadmap.md](roadmap.md)                           | Phase-by-phase roadmap                           |
| [release/releasenotes.md](release/releasenotes.md) | Shipped features, bug fixes, breaking changes    |

## 📁 Active phase plans

Plans live at `.claude/plans/*.md`. **Active plan:** [`.claude/plans/p3.0-foundations-finishout.md`](../.claude/plans/p3.0-foundations-finishout.md) (P3.0 Foundations close-out). Strategic blueprint: [`.claude/plans/blueprint-INDEX.md`](../.claude/plans/blueprint-INDEX.md).

## 🗂️ Archived (28 May 2026)

10 legacy docs moved to [`_archive/`](_archive/) when the new 4-folder structure landed. See [`_archive/README.md`](_archive/README.md) for the old → new content mapping. Three new-home docs still have gaps from the archive worth a targeted merge session:

- `architecture-three-layer.md` → `architecture.md` (three-layer detail not yet merged in)
- `db-gate-model.md` → `runbook.md` appendix (migration safety catalog not yet merged in)
- `system-config.md` → `foundations/identity-roles.md` (operator-tunable catalog not yet merged in)

## 📞 Getting help

- **Approach / strategy** → [approach.md](approach.md) + [journeys.md](journeys.md)
- **How to implement X** → the relevant module doc above
- **How to deploy or operate** → [runbook.md](runbook.md)
- **What to build next** → [roadmap.md](roadmap.md) + [pending-decisions.md](pending-decisions.md) + the active plan in `.claude/plans/`
- **DB schema** → [db-v2/overview.md](db-v2/overview.md)
- **Code rules** → [CLAUDE.md](../CLAUDE.md)

## Version history

- **25 Jun 2026** — Added [adr/015-solution-marketplace-freeze-waiver.md](adr/015-solution-marketplace-freeze-waiver.md) (P3.13 Solution Marketplace umbrella freeze waiver — enumerated 5 tables + 5 additive cols + `blueprint_sections` generalize; resolves the `endorsements.entity_type` / `workflow_state` enum questions). P3.13 plan: [`.claude/plans/p3.13-solution-marketplace.md`](../.claude/plans/p3.13-solution-marketplace.md).
- **14 Jun 2026** — Added [saathi-skill-tracks.md](saathi-skill-tracks.md) (talent pipeline: 6 Fellow tracks = SwaVikas tracks, project-application matrix, hour-ladder leveling, Authority Badges) + [saathi-100h-portfolio.md](saathi-100h-portfolio.md) (the 100-hour public evidence file: 1·1·1 immersion model + template + worked example).
- **12 Jun 2026** — Added [design-language.md](design-language.md) (UX north star v1, P3.7 audit) + redesign spec [`.claude/plans/p3.7-ux-northstar.md`](../.claude/plans/p3.7-ux-northstar.md) (homepage / problem detail / member profile, slice-per-PR).
- **31 May 2026** — Active plan set to [`p3.0-foundations-finishout.md`](../.claude/plans/p3.0-foundations-finishout.md): close out Foundations (Storage F1, Observability F2). HelpAnchor / hard rule #12 deferred for pilot (see [pending-decisions.md](pending-decisions.md)). Payments + notification primitives folded into P3.1.
- **28 May 2026** — Re-plan landed. New 4-folder structure: `foundations/`, `units/`, `community/`, `governance/`. Added [i18n-postponed.md](i18n-postponed.md). CLAUDE.md trimmed (530 → 153 lines). Hard rule 7 revised to "one module slice per session" post-v2-freeze. Plan: [`.claude/plans/i-want-to-reduce-quiet-token.md`](../.claude/plans/i-want-to-reduce-quiet-token.md).
- **26 May 2026** — Added `operating-process.md` (since folded into [runbook.md](runbook.md)).
- **25 May 2026** — Added `testing-playwright-local.md` and `system-config.md` (both folding into the new structure).
- **22 May 2026** — Added [db-v2/freeze-review.md](db-v2/freeze-review.md). DB v2 freeze locked.
- **27 Apr 2026** — Initial index creation.
