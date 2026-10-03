# SevaPremi v2 database — freeze checklist (12-month go/no-go)

> **Status:** DRAFT blueprint — awaiting founder approval. · **Date:** 21 May 2026
>
> Walks the full 12-month roadmap and shows each feature lands **without
> altering an existing table or backfilling**. Companion to
> [overview](overview.md), [migration-map](migration-map.md), [tables](tables.md).
> Roadmap source: the blueprint chapters (00–10), the active phase plans,
> and the agent roadmap synthesis (21 May 2026).

## The acceptance test

For every roadmap feature: _"Can it land without `ALTER`-ing an existing
table, changing a type, narrowing a constraint, or backfilling?"_ If yes →
**GO**. The feature lands via one of these freeze-safe classes:

| Class | Means                                                                        | Breaks freeze?       |
| ----- | ---------------------------------------------------------------------------- | -------------------- |
| **E** | An existing/`[now]` table already holds it — just insert data                | No                   |
| **A** | An additive new table (`[on-ship]`) with **no FK from an existing table**    | No — purely additive |
| **C** | A config / threshold / SLA / CTA-override **row** (data, not schema)         | No                   |
| **J** | A `metadata`/`extras` **jsonb** key on a table that already has one          | No                   |
| **W** | An enum **value already present** in the wide-frozen set                     | No                   |
| **F** | A `formula_version` bump + recompute (numbers change, schema doesn't)        | No                   |
| **X** | _(none — the former FK exception is removed; see "Freeze exceptions: none")_ | n/a                  |

Anything that would need a real `ALTER` is a freeze violation and must be
re-designed into one of the classes above **before** SQL.

---

## Per-domain walk

### 1 · Identity / Personas — GO

| Feature                                                                    | Lands via                                                                                                         |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Multi-persona profiles                                                     | E (`profiles.personas[]`)                                                                                         |
| Under-18 suppression + guardian consent                                    | E (`profiles.is_under_18`/`guardian_id`/`identity_suppressed`) + A (`consent_receipts`)                           |
| Polymorphic follows                                                        | E (`user_follows`)                                                                                                |
| DPDP consent / export / delete; reformed-actor re-entry; beneficiary panel | A (`consent_receipts`, `reformed_actor_re_entries`); beneficiary validation via `endorsements`/`consent_receipts` |
| Nightly trust refresh                                                      | E (`user_trust_metrics`) + F                                                                                      |

### 2 · Content — GO

| Feature                                          | Lands via                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Ideas tab + one-level replies                    | E (`idea_details`, `comments`)                                                        |
| `news` content type (media house)                | W (`content.type='news'` already in the set)                                          |
| Solution Template DAG + agentic runs             | A (`solution_template_steps/edges/step_types`, `solution_runs/run_steps/assignments`) |
| Beneficiary-Voice gate on templates              | E (`solution_details.beneficiary_validation_status`)                                  |
| Success/failure/interim stories + retrospectives | A (`story_details`) + E (`retrospectives`)                                            |
| Problem relations graph                          | E (`entity_relations`)                                                                |
| Locality Pulse (nightly AI intake)               | E (`ai_suggestions`, kind `inferred_problem` is W)                                    |
| Polymorphic comments (toxic AI classify)         | E (`comments`, `ai_suggestions` kind `moderation_flag`)                               |

### 3 · Trust, Endorsements & Badges — GO

| Feature                                                                        | Lands via                                                 |
| ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Full badge taxonomy incl. mediator/CA/ecologist/saathi/agriculture/social-work | W (`authority_credentials.kind` frozen wide, 16 values)   |
| Weighted, revocable endorsements (4 kinds)                                     | E (`endorsements`)                                        |
| Trust score nightly                                                            | E + F (`formula_version`)                                 |
| Outcome Verifier 6/12/24-mo attestation                                        | A (`outcome_verifications`)                               |
| Manufactured-endorsement anomaly detection                                     | E (`ai_suggestions` kind `endorsement_anomaly_flag` is W) |

### 4 · Action Circles — GO

| Feature                                                     | Lands via                                                           |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| Mission unit, ≤3 changeleaders, lifecycle                   | E (`action_circles`, `action_circle_members`)                       |
| Solution Template now optional                              | E (`anchor_solution_id` nullable)                                   |
| Subprojects (8 kinds), milestones, tasks, obstacles         | E                                                                   |
| Multi-problem circles                                       | E (`action_circle_problems` create-now; +rows)                      |
| P-P-N-C caps, gov participation, exits, OGD refs, blackouts | A (governance overlay on `missions`, E5)                            |
| Mission impact metrics + SDG rollup                         | E (`impact_metrics` — entity_type widened to include `mission`)     |
| Mission (strategic parent, Nat/State/District)              | A (`missions` + `mission_solution_templates` — shipped 05 Jun 2026) |
| Mission followers / comments / tags / endorsements          | E via ADR-006 widening (see **Freeze exception** note below)        |

> **Freeze exception — ADR 006 (05 Jun 2026):** `mission` was promoted to a
> first-class polymorphic peer of `action_circle`. 8 IN-list CHECK constraints
>
> - `auth_can_see()` were widened in migration
>   `20260605000001_p3_3_missions_adr006.sql`. This is a **superset widening**
>   (no backfill, no column change, non-destructive) scoped strictly to the single
>   value `'mission'`. Rationale + rollback: [ADR 006](../../docs/adr/006-missions-first-class-entity.md).

### 5 · Local Circles & SevaMilan — GO

| Feature                                   | Lands via                                                       |
| ----------------------------------------- | --------------------------------------------------------------- |
| ₹365 circles + memberships                | E (`local_circles`, `local_circle_members`, `membership_tiers`) |
| Recurring meetups + RSVP + meeting places | E (`local_circle_meetups`, `_rsvps`, `meeting_places`)          |
| Kendra hubs + activation criteria         | A (`kendras`, `kendra_activation_criteria`)                     |
| Seva Milan umbrella UI                    | (UI only — no schema)                                           |

### 6 · Events — GO

| Feature                                             | Lands via                                    |
| --------------------------------------------------- | -------------------------------------------- |
| Top-level events + circle linkage + RSVP/attendance | E (`events`, `event_rsvps.attended_at`)      |
| Webinars (recording/captions/viewers)               | A (`webinars`)                               |
| SevaThons + participants + outputs                  | A (`sevathons`, `_participants`, `_outputs`) |
| Annual summit                                       | A (`summits`)                                |

### 7 · Learning (SwaVikas) — GO

| Feature                                  | Lands via                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 6-dimension tracks, modules, voice-first | A (`SwaVikas_tracks`, `SwaVikas_modules`)                                                           |
| Paid tiers (₹999/2499/4999) via Razorpay | A (`SwaVikas_enrolments`) + E (`webhook_events`, `subscriptions`)                                   |
| Quiz/module completion, mentor pairings  | A (`SwaVikas_completions`, `SwaVikas_mentor_pairings`)                                              |
| Badge on certification (3-yr expiry)     | A (`SwaVikas_certifications`) → E (`authority_credentials.source_track_id`, `expires_at` exist now) |
| Certificates (PDF)                       | E (`certificates` registry)                                                                         |

### 8 · SevaLeaders — GO

| Feature                                  | Lands via                                                   |
| ---------------------------------------- | ----------------------------------------------------------- |
| 5 SevaLeader sub-directories, filterable | E (`sevaleader_profiles` projection + `entity_tags` facets) |
| Opt-in availability/rate                 | A (`sevaleader_availability`)                               |

### 9 · Saathi — GO

| Feature                                        | Lands via                                              |
| ---------------------------------------------- | ------------------------------------------------------ |
| Application pipeline + offer/cert              | E (`saathi_applications`, `certificates`)              |
| Mandate axis (scope × role × term)             | E (`saathi_assignments`)                               |
| Seva-hours ladder (10/30/100/250/500h)         | E (`seva_hours_ledger`; tier derived)                  |
| Cohorts, recruitment tracking                  | A (`saathi_cohorts`, `_cohort_members`)                |
| Care pods, sabbaticals, crisis fallback        | A (`saathi_care_pods`, `_checkins`, `_sabbaticals`)    |
| Governance bodies (forum/council/elders/youth) | A (`governance_bodies`, `_members` — uniform registry) |
| Youth payouts (PII, TDS)                       | A (`youth_payouts`)                                    |

### 10 · Location — GO

| Feature                                           | Lands via                                                                     |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| 9-layer geography + PostGIS + canonical paths     | E (`localities.layer`/`path`/`canonical_url_path`/geo)                        |
| DAG relations + disambiguation + planning regions | E (`locality_disambiguations`, `planning_regions`) + A (`locality_relations`) |
| Saturation metrics                                | A (`locality_saturation_metrics`)                                             |
| Region archetypes                                 | E (`localities.archetype`)                                                    |

### 11 · Help & Feature Requests — GO

| Feature                                              | Lands via                                        |
| ---------------------------------------------------- | ------------------------------------------------ |
| Help articles, glossary, persona pages               | E (`help_articles`)                              |
| Feature requests + votes + comments                  | E                                                |
| Accessibility concerns board                         | A (`accessibility_concerns`)                     |
| Support / complaint / grievance + DPDP data-requests | E (`support_tickets`, `support_ticket_messages`) |
| First-time tour                                      | E (`profiles.tour_completed_at`)                 |

### 12 · Monetization & Memberships — GO

| Feature                                       | Lands via                                               |
| --------------------------------------------- | ------------------------------------------------------- |
| ₹365 State Pass, digest/SwaVikas/patron tiers | E (`membership_tiers`, `subscriptions`, `transactions`) |
| Razorpay webhook idempotency                  | E (`webhook_events`, unique `(source,event_id)`)        |
| Patron 25% concentration cap                  | C/materialised-view + trigger (data, not schema)        |
| Seva-hours redemption                         | E (`seva_hours_ledger.redemption_id`)                   |
| Non-custody donations                         | E (`donation_referrals`)                                |

### 13 · Commerce (SevaShop / Digest) — GO

| Feature                                      | Lands via                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| SevaShop listings + **non-custodial** orders | A (`sevashop_listings`/`sevashop_orders` — record buyer↔seller + provider payment refs; **no escrow / no fund-holding**) |
| SevaShop physical goods (PII shipping)       | E (`sevashop_orders.shipping_address_encrypted`)                                                                         |
| Locality digest issues + paid tiers          | A (`digest_issues`) + E (`digest_subscriptions`)                                                                         |
| Patron tiers                                 | A (`patrons`, `patron_subscriptions`)                                                                                    |
| Anti-MLM royalties                           | A (`solution_template_royalties` — no downstream column)                                                                 |
| Inbound grants                               | A (`grant_applications/awards/reports`)                                                                                  |

### 14 · Media / Voice — GO

| Feature                                         | Lands via                                                                                                               |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Voice intake (conversations/utterances/intents) | A (links `ai_suggestions`/`ai_interactions` by plain uuid — no FK)                                                      |
| Editorial pipeline, Slow News, social publishes | A (`editorial_drafts`, `charter_classifier_blocks`, `slow_news_exceptions`, `social_publishes`) + E (`editorial_inbox`) |
| Wisdom Compass corpus/outputs/audits            | A (`compass_*`)                                                                                                         |
| Charter versions + ratification                 | A (`charter_versions`)                                                                                                  |
| Embeddings (semantic search/dedup/suggest)      | E (`embeddings`, pgvector enabled now)                                                                                  |
| AI cost caps / daily aggregation                | A (`ai_cost_limits`) + view over `ai_interactions`                                                                      |
| New AI surfaces (18 kinds)                      | C (insert a row in `ai_suggestion_kinds` — D1 lookup)                                                                   |

### 15 · Crisis — GO

| Feature                                                   | Lands via                                   |
| --------------------------------------------------------- | ------------------------------------------- |
| Crisis Mode pages, declare/verify/off-ramp, 14-day expiry | E (`crisis_events`) + C (pg_cron)           |
| Distress classifier → responder queue                     | W (`ai_suggestions.kind='distress_signal'`) |
| Evergreen helpline directory                              | A (`crisis_helplines`)                      |

### 16 · Government — GO

(Covered by cluster 8 governance overlay.) Scheme directory: A
(`government_schemes`, `content_schemes`). Apolitical lock / election
blackout: A (`election_window_blackouts`) + app enforcement.

### 17 · Mediation / Care — GO

| Feature                      | Lands via               |
| ---------------------------- | ----------------------- |
| 3-tier mediation cases (PII) | A (`mediation_cases`)   |
| Saathi care                  | (cluster 9 care tables) |

### 18 · Awards / SevaThons — GO

| Feature                                                      | Lands via                                                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Awards + nominations + peer reviews + anomaly + micro-grants | A (`awards`, `_nominations`, `_peer_reviews`, `_anomaly_findings`, `micro_grants`) |
| SevaThons                                                    | A (cluster 20)                                                                     |

### 19 · v2.1 additions (commitments · growth · partners · SevaYatra) — GO

The 21 May 2026 rebrand/expansion (cluster 23) lands without altering any
frozen table. Points-only wallet, single-level affiliate, and non-custodial
partner payouts are the compliance-shaped choices (see [decisions Part D](decisions.md)).

| Feature                                                 | Lands via                                                                                 |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Points wallet (no held money; PPI-free)                 | E (`wallets.points_balance`/`lifetime_points`) + A (`points_ledger` append-only)          |
| Time + money commitments to a circle/mission            | A (`seva_commitments`) — links circle/mission by uuid                                     |
| Claim a scraped placeholder profile/org                 | E (`profiles.is_placeholder`/`claimed_by`/`claimed_at`) + A (`claims` claimant↔editorial) |
| Content providers (SwaVikas / media partners)           | A (`content_providers`)                                                                   |
| Revenue-share with providers / entrepreneurs            | A (`revenue_share_agreements`) + F (`split_formula_version` — re-tune is a recompute)     |
| Partner payouts (PII, TDS — **non-custodial record**)   | A (`partner_payouts`, mirrors `youth_payouts`; provider payment refs, no fund-holding)    |
| Promo / discount codes + redemptions                    | A (`promo_codes`, `promo_code_redemptions`)                                               |
| Affiliate program (**single-level only — anti-MLM**)    | A (`affiliates`, `affiliate_referrals` — no downstream/upline column, by design)          |
| Internal ads / promoted entities                        | A (`promotions` — editorial-placed over the closed `entity_type` set)                     |
| Membership add-ons (à-la-carte over a tier)             | A (`membership_addons`) + E (`subscriptions`, `transactions`)                             |
| SevaYatra (immersion trips/journeys) + participants     | A (`yatras`, `yatra_participants`) + E (`events.format` value is W)                       |
| Org relationship roles (owner/admin/supporter/leader/…) | W (`org_members.relationship` frozen wide) — multi-org needs no `ALTER`                   |
| Kendra layer (area_cluster/district/state)              | W (`kendras.layer` frozen wide)                                                           |
| Generalized seva-hours across all of SevaPremi          | E (`seva_hours_ledger` source generalized beyond Saathi)                                  |

### Cross-cutting — GO

| Concern                                                 | Lands via                                                                  |
| ------------------------------------------------------- | -------------------------------------------------------------------------- |
| i18n for any new UGC entity                             | uniform `*_i18n` pattern (A — additive sidecar)                            |
| New `audit_log` entity types                            | E (`entity_type` is free text; no enum)                                    |
| New `ai_suggestions` surfaces/kinds                     | W (frozen wide)                                                            |
| pgvector model swap                                     | E same-dim re-embed (`model`); different dim → additive `embeddings_<dim>` |
| New tunables (caps, SLAs, rate limits, CTA experiments) | C (config rows)                                                            |
| No-AI cadence, generations audit, succession (P5)       | A (`no_ai_cadence_log`; succession tables additive when P5 lands)          |

---

## Freeze exceptions: none

The earlier draft kept one exception (adding FK constraints to
`ai_suggestions`/`ai_interactions` later). That is **removed.**
`intent_id`/`conversation_id`/`run_step_id` stay **plain `uuid`,
application-validated, with no DB FK ever** — so when the voice/run tables
ship, nothing on the frozen tables is touched (no `ALTER`, no
`VALIDATE CONSTRAINT`, no validation lock). The 12-month plan now has
**zero** "touch an existing table" events. (Adding an FK to a populated
table is not free — it can fail on orphan ids and takes locks during
validation — which is exactly why we avoid it rather than schedule it, per
the reviewer's point.)

## Residual risks (would re-open the freeze early)

- **DPDP rule change** mandating a new PII shape (e.g. consent-artifact
  schema) — would force a real column. Mitigation: `consent_receipts` +
  `metadata jsonb` absorb most plausible shapes.
- **Content-core pivot** (e.g. a type that genuinely can't be a `content`
  row + sidecar). None foreseen across the 18 domains above.
- **Scale 10×** beyond modelled (e.g. `embeddings`/`reactions` need a
  different physical layout). Mitigation: **new indexes** and **new child
  partitions** are not frozen. Note: `audit_log` (and any monthly-partitioned
  table) is **created partitioned at freeze** — converting a populated plain
  table to partitioned later _would_ be a real migration, so it is not
  deferred. Only adding further child partitions / indexes is "performance
  work."
- **Commerce custody pressure** — if a SevaShop feature ever required
  holding funds, that's a policy + licensing decision (RBI PA), not a
  schema one; non-custody stays the hard line.

## Verdict

**GO (rev. 21 May 2026, post-review).** All 18 roadmap domains +
cross-cutting concerns land via classes E / A / C / J / W / F — **zero freeze
exceptions** (the former additive-FK exception is removed). Under the
**core-freeze** decision, ~36 new tables are created now and ~39 land
additively with their features — none altering a frozen table. The blueprint
is internally consistent (model + catalog + migration map + RLS + storage)
and ready for founder approval. **Next step after approval:** Phase C — the
Drizzle schema + migrations + RLS + negative tests, one reviewable chunk at
a time, Test before Live, via GitHub Actions.

> **Post-red-team update (22 May 2026).** An adversarial pre-freeze review
> ([freeze-review.md](freeze-review.md)) found three freeze-breakers this
> checklist's GO had missed — two create-now→forward FKs (**R1**), a too-narrow
> attachment `entity_type` enum (**R2**), and unspecified `ON DELETE` / DPDP-
> erasure semantics (**R4**) — plus under-widened churn enums (**R5**). All were
> applied to the blueprint the same day (see the freeze-review **Resolution
> log**). The GO holds **with those fixes in place**; D1 (`ai_suggestions.kind`
> lookup), D2 (hard-rule-7 cutover waiver) and D5 (`stakeholders.category`)
> remain founder rulings that do not block the freeze.
