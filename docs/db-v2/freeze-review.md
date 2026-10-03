# SevaPremi v2 database — freeze red-team review

> **Status:** DRAFT review — adversarial pre-freeze audit. · **Date:** 22 May 2026 · **Reviewer:** ajay@10xgrowth.com
>
> Companion to [overview](overview.md), [decisions](decisions.md), [erd](erd.md),
> [tables](tables.md), [migration-map](migration-map.md), [rls-matrix](rls-matrix.md),
> [storage-r2-map](storage-r2-map.md), [freeze-checklist](freeze-checklist.md),
> [data-entry-flows](data-entry-flows.md), [consent-and-dpdp](consent-and-dpdp.md).
>
> A principal-architect red-team of the v2 blueprint **before** it is approved
> and frozen for 12 months. Read-only audit — surfaces freeze-survival risks and
> the high-level systems maps that the blueprint was missing. Findings are for
> the founder to rule on; no locked decision (decisions.md A1–A8) is overridden
> here.

**Reviewer stance:** the blueprint is strong — polymorphic core, config/threshold
tables, `formula_version`, wide-frozen enums, storage triples, core-freeze. The
job here is the cracks. Three break the freeze as written; all three are cheap to
fix _before_ SQL.

A framing note that drives everything below: under **core-freeze**
(decisions.md, 21 May 2026) only the **~36 create-now tables** plus the
**cross-cutting CHECK enums and FK seams on them** are truly frozen. The ~50
`[fwd]` tables are created on-ship and their shapes can still change. So the real
freeze surface is small — and all three blockers live exactly on it.

---

## 1 · Executive summary

**Top 5 freeze-survival risks (ranked):**

| #      | Risk                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | One-line mitigation                                                                                                                                                                                                                                                                  |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **R1** | Two **create-now** tables declare real FKs to **forward** tables — `authority_credentials.source_track_id → SwaVikas_tracks` (tables.md cl.2) and `action_circles.campaign_id → campaigns` (tables.md cl.8). Both targets are `[on-ship]` (migration-map 3b). Satisfying these needs either pre-creating the targets or a later `ALTER ADD CONSTRAINT` — **which the blueprint itself bans** (freeze-checklist "Freeze exceptions: none").                                                                            | Demote both to plain `uuid`, app-validated, **no DB FK ever** (the `ai_suggestions.intent_id` pattern), _or_ promote the two targets to create-now.                                                                                                                                  |
| **R2** | The polymorphic attachment `entity_type` CHECK is frozen at **6 canonical values** (`content\|action_circle\|local_circle\|event\|stakeholder\|profile`, tables.md Conventions), but forward features attach through `media`/`entity_tags`/`comments` for entities **not in the set** — `sevashop_listing`, `micro_grant`, `compass_corpus_item` (storage-r2-map "via media"), and SevaShop listings must be `entity_tags`-filterable (freeze-checklist cl.13). Adding values later = editing a CHECK = freeze-break. | Pre-widen the canonical `entity_type` enum **now** to every forward entity that will ever bear media/tags/comments/relations. Consistent with the blueprint's own "freeze enums wide" rule — just under-enumerated.                                                                  |
| **R3** | Only `audit_log` is created partitioned (tables.md cl.21). Yet the scale plan offers "**add child partitions**" as the mitigation for `reactions`/`embeddings` at 10× (freeze-checklist Residual risks) — impossible on a non-partitioned table without a converting migration, which the same paragraph admits "_would_ be a real migration." Internal contradiction.                                                                                                                                                | Decide the partitioned-at-freeze set **now** (audit_log + `reactions`, `share_events`, `ai_interactions`, `notifications`, `stage_transitions`, `points_ledger`, `seva_hours_ledger`). Partitioning at freeze is free; converting later is the one un-deferrable physical migration. |
| **R4** | FK `ON DELETE`/`ON UPDATE` semantics are **unspecified across all ~131 tables**, and are frozen schema properties. DPDP right-to-erasure (consent-and-dpdp §7) collides with append-only `actor_id` references in `audit_log`/`endorsements`/`revisions` (rls-matrix invariant 5).                                                                                                                                                                                                                                    | Specify `ON DELETE` per FK and a pseudonymize/tombstone erasure model **now**; confirm `actor_id` is treated as a pseudonymous key retained for audit.                                                                                                                               |
| **R5** | Churn-prone enums under-enumerated: `webhook_events.source` = `{razorpay,bhashini}` (2) but NGO/partner + Resend/MSG91 webhooks are in scope (flows 21, 26); `subprojects.kind` omits `legal_action`/`procurement` that **pending-decisions.md names as likely**; `authority_credentials.kind` (14) omits agriculture/social-work despite rural pilot Patdi.                                                                                                                                                          | Pre-widen each now (data-only seeding of new values is impossible once a CHECK is frozen).                                                                                                                                                                                           |

**Verdict: ✅ Yes — with fixes.** The architecture is freeze-worthy. The blocking
items are **R1, R2, R3** (genuine freeze-breakers as written) and **R4** (frozen
`ON DELETE` semantics must be decided before SQL, not discovered later). All four
are cheap "decide-now" schema edits, not redesigns — none touches a locked
decision (decisions.md A1–A8). **R5** is strongly recommended, not strictly
blocking. Resolve R1–R4, re-run the freeze-checklist acceptance test against the
entity_type enum and the FK seams, and the blueprint is safe to freeze.

---

## 2 · Ecosystem mindmap (GAP — new)

```mermaid
mindmap
  root((SevaPremi))
    People and personas
      Concerned Citizen
      Activist and Connector
      Changeleader
      Domain Expert
      Stakeholder Rep
      Donor Funder CSR
      Inspiration Curator
      Researcher Journalist
      Beneficiary
      Internal Editorial and Saathi
    Core domains
      Content problem idea solution story inspiration news
      Action Circles missions
      Local Circles and SevaMilan
      Events Webinars Yatra Sevathons
      Stakeholders and Organizations
      Taxonomy tags categories facets
      Geography 9 layers and planning regions
    Trust and people-ops
      Authority badges
      Endorsements weighted
      Trust metrics nightly
      Saathi field network
      Governance bodies and Kendras
      SwaVikas learning
      SevaLeaders projection
    Growth and money non-custody
      Memberships and State Pass
      Points wallet non-monetary
      Donation referrals recorded
      SevaShop and Patrons and Grants
      Affiliates and Promos single-level
      Partner payouts recorded
    The four engines
      Matching feed
      Trust priority scoring
      CTA per viewer entity
      Endorsement weight and revoke
    Shared infrastructure
      Auth Supabase and profiles 1to1
      RLS and auth_can_see
      PII redact and safe views and pgsodium
      Storage triple bucket key visibility
      i18n sidecars and Bhashini
      AI suggestions and interactions human-accept
      Embeddings pgvector
      Observability audit_log and PostHog and Sentry
      Config thresholds SLAs rate limits
    Help safety governance
      Help articles and HelpAnchor
      Feature requests
      Support grievance DPDP data-request
      Crisis mode and helplines
      Mediation 3-tier
      Charter and Compass
    External integrations
      Razorpay payments
      Bhashini ASR and translation
      MSG91 OTP and Resend email
      Maplibre and tile provider
      LGD and OSM and India Post geodata
      Cloudflare R2 future storage
      NGO and partner webhooks
```

---

## 3 · Domain map (reconciled against the clusters)

`erd.md`'s per-cluster diagrams run **1–22**; `tables.md` adds **cluster 0**
(extensions) and **cluster 23** (v2.1). So the live blueprint is **24 cluster
numbers, ~131 tables**. (Note: the "22 clusters" framing matches erd.md's 1–22;
tables.md's 0 and 23 are additions.)

**Tier legend:** **Core** = create-now, load-bearing for live features ·
**Supporting** = create-now infra/config · **Forward** = `[fwd]`, created on-ship.

| Cl  | Purpose                                  | Owns (key tables)                                                                                                       | Reads/writes (deps)                                                                   | Coupling verdict                                                                                                                                                                                      |
| --- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Extensions, helper fns, service accounts | pg* extensions; `auth_can_see`, `redact\_*`                                                                             | —                                                                                     | n/a (supporting)                                                                                                                                                                                      |
| 1   | Identity & prefs                         | `profiles`, `organizations`, `org_members`, `user_*`, `consent_receipts`[fwd]                                           | → localities; ← almost everything (author/owner)                                      | **Core, loose.** Freeze-safe. ✅ `organizations` merged into cl.7 `stakeholders` (E1, 22 May 2026).                                                                                                   |
| 2   | Authority & trust                        | `authority_credentials`, `endorsements`, `user_trust_metrics`, `platform_roles`                                         | → profiles; **→ SwaVikas_tracks (R1)**; ← content/circles via polymorphic `entity_id` | **Core, tight to content.** `endorsements.entity_type` = `content\|action_circle` only — endorsing org/stakeholder later = enum edit. **R1 lives here.**                                              |
| 3   | Location                                 | `localities`, `planning_regions`, relations, disambiguations                                                            | ← content, circles, stakeholders, saathi, events                                      | **Core, loose.** Solid. Cutover `type→layer` remap (B3) is a one-time judgment-call migration.                                                                                                        |
| 4   | Content core + sidecars                  | `content` + 5 `_details` + DAG[fwd]                                                                                     | → categories, localities, profiles                                                    | **Core, tight by design (A1).** Healthy — sidecars inherit parent RLS. ⚠ `problem_details.status` _and_ `content.current_stage` are two overlapping lifecycle axes.                                   |
| 5   | Cross-cutting attachments                | `media`, `reactions`, `comments`, `flags`, `revisions`, `entity_relations`, `share_*`, `moderation_actions`             | polymorphic over the **closed 6-value** `entity_type`                                 | **Core, the keystone — and the chokepoint. R2 lives here.** Every forward attachable entity must be in the enum _now_.                                                                                |
| 6   | Taxonomy & facets                        | `tags`, `entity_tags`, `categories`, `category_meta`                                                                    | ← content (`category_id`), all listables (`entity_tags`)                              | **Core, loose — but gated by R2.** A3's "one filter mechanism" only works for entity types in `entity_tags.entity_type`.                                                                              |
| 7   | Stakeholders                             | `stakeholders`, `content_stakeholders`, schemes[fwd]                                                                    | → organizations (nullable), localities                                                | **Core, loose.** ⚠ Duplicates cl.1 `organizations` (kind enums overlap; same NGO claimable as both — consent-and-dpdp §9).                                                                            |
| 8   | Action Circles                           | `action_circles`, members, subprojects, milestones, tasks, obstacles, governance[fwd]                                   | → content (anchor/problems), localities; **→ campaigns (R1b)**                        | **Core, internally tight (fine).** **R1b lives here.** Two-family split (A2) is sound.                                                                                                                |
| 9   | Local Circles & SevaMilan                | `local_circles`, members, meetups, rsvps, `meeting_places`                                                              | → localities                                                                          | **Core, loose.** Clean separation from cl.8 per A2.                                                                                                                                                   |
| 10  | Events                                   | `events`, `event_rsvps`, `webinars`[fwd], yatras (cl.23)                                                                | → localities; polymorphic link to either circle family                                | **Core, loose.** ⚠ `events.visibility` = `public\|members_only` — a _different_ enum than `content.visibility` (overview §1 flagged this divergence; v2 deliberately keeps it as an "audience axis"). |
| 11  | Learning (SwaVikas)                      | `SwaVikas_*`[fwd], `certificates` (now)                                                                                 | → authority_credentials, profiles                                                     | **Mostly forward.** ⚠ `certificates` is a create-now registry mixed into a forward cluster; it also **duplicates** Saathi PDF columns (projection, not source).                                       |
| 12  | SevaLeaders                              | `sevaleader_profiles`, availability[fwd]                                                                                | ← content/circles/badges (computed)                                                   | **Core, loose.** ⚠ `score` has **no `formula_version`** (unlike trust score).                                                                                                                         |
| 13  | Saathi field network                     | `saathi_*`, `seva_hours_ledger`, `governance_bodies`[fwd], `kendras`[fwd]                                               | → localities, profiles, consent_receipts                                              | **Doing 3 jobs.** Saathi lifecycle + platform governance bodies + physical hubs in one cluster. Schema-fine, but conceptually overloaded.                                                             |
| 14  | Help & support                           | `help_articles`, `feature_request*`, `support_*`                                                                        | polymorphic `subject_entity_*`                                                        | **Core, loose.** `support_tickets` is also the DPDP grievance channel — good consolidation.                                                                                                           |
| 15  | Crisis                                   | `crisis_events`, `crisis_helplines`[fwd]                                                                                | → localities                                                                          | **Core+fwd, loose.** ⚠ helplines modeled twice (inline jsonb + table during transition).                                                                                                              |
| 16  | Mediation                                | `mediation_cases`, `mediation_case_parties`                                                                             | → profiles                                                                            | **Forward, isolated.** Heading says "1 table"; it's 2. PII-heavy, editorial-only — good.                                                                                                              |
| 17  | Money & memberships                      | `membership_tiers`, `wallets`, `transactions`, `subscriptions`, `donation_referrals`, `webhook_events`, `points_ledger` | → organizations (NGO), profiles                                                       | **Core, loose.** Non-custody held cleanly (rule 6). ⚠ `webhook_events.source` too narrow (R5).                                                                                                        |
| 18  | Commerce & government                    | `sevashop_*`, `patrons`, `grants`, **P-P-N-C overlay**                                                                  | overlay anchors on `action_circles`                                                   | **Grab-bag — two unrelated domains.** All forward. Heading "15 tables" vs summary "12" vs my count ~16 — counts don't reconcile.                                                                      |
| 19  | Media / voice & editorial                | `conversations`, `utterances`, `intents`, `solution_runs`, `editorial_*`, `compass_*`, `charter_versions`               | → ai_suggestions (no FK), content                                                     | **Forward, heavy.** The DAG-executor + voice design is the most over-built area (see §9).                                                                                                             |
| 20  | Awards / SevaThons                       | `awards*`, `micro_grants`, `sevathons*`, `summits`                                                                      | → content, events, ai_suggestions                                                     | **Forward.** ⚠ `summits` referenced in freeze-checklist + rls-matrix but **absent from tables.md**.                                                                                                   |
| 21  | AI & observability                       | `ai_suggestions`, `ai_interactions`, `embeddings`, `audit_log`, `editorial_inbox`                                       | polymorphic source/subject (no FK)                                                    | **Core, loose by design.** The no-FK uuid discipline here is exactly what R1 should copy. ⚠ partitioning gap (R3).                                                                                    |
| 22  | Config & system                          | `system_config`, `system_thresholds`, `stage_slas`, `cta_overrides`, rate-limits                                        | read by engines                                                                       | **Supporting, loose.** This is what buys most of the freeze. Excellent.                                                                                                                               |
| 23  | v2.1 additions                           | `seva_commitments`, `claims`, affiliates/promos, partner_payouts, yatras                                                | → many by uuid                                                                        | **Mostly forward, single-level (anti-MLM).** ⚠ `referral_clickthroughs` (renamed from `story_to_vastra_clickthroughs`) is in migration-map but **absent from tables.md/rls-matrix**.                  |

**Coupling diagram — where cross-cluster FKs will hurt for a year:**

```mermaid
flowchart LR
  subgraph CORE["Create-now core (frozen)"]
    AC[action_circles]
    AUTH[authority_credentials]
    CT[content]
    ET[entity_tags / media / comments]
  end
  subgraph FWD["Forward on-ship (shapes still mutable)"]
    CMP[campaigns]
    JT[SwaVikas_tracks]
    SHOP[sevashop_listing]
    MG[micro_grant]
    CC[compass_corpus_item]
  end

  AC -. "campaign_id FK (R1b) — illegal at create-now" .-> CMP
  AUTH -. "source_track_id FK (R1) — illegal at create-now" .-> JT
  SHOP -. "needs entity_tags + media (R2)" .-> ET
  MG -. "receipts via media (R2)" .-> ET
  CC -. "scans via media (R2)" .-> ET
  CT --> ET

  classDef bad stroke:#c00,stroke-width:2px;
  class AC,AUTH,CMP,JT,SHOP,MG,CC,ET bad;
```

The dashed edges are the only cross-cluster couplings that break the freeze.
Everything else is loose or polymorphic-by-uuid. Fix the dashed edges and the
domain coupling is freeze-safe.

---

## 4 · Module-communication map (GAP — new)

```mermaid
flowchart TB
  USER([Viewer / author]) -->|Server Action write| WRITE
  USER -->|Route Handler read| READ

  subgraph WRITE["Synchronous writes (Server Actions, RLS-gated)"]
    direction LR
    Wc[content + _details + content_i18n]
    Wr[reactions / share_events]
    We[endorsements]
    Wf[flags]
    Wm[circles / subprojects / milestones]
  end

  subgraph TRG["Triggers (SECURITY DEFINER, same txn)"]
    direction LR
    Tcount[bump denorm counters on content/circle]
    Ttags[sync content.tags_cache from entity_tags]
    Tstage[stage_transitions append]
    Taudit[audit_log append]
    Tweight[endorsement weight compute]
    Tcap[<=3 leader / reply-depth / sensitive-cat guards]
  end

  subgraph CRON["pg_cron (nightly / periodic)"]
    direction LR
    Ntrust[user_trust_metrics recompute]
    Nint[user_interests]
    Nlead[sevaleader_profiles]
    Nsat[locality_saturation_metrics]
    Ncrisis[crisis 14-day expire / gov cap log]
  end

  subgraph AI["AI path (never silent — rule 3)"]
    AIs[ai_suggestions  svc-insert only]
    AIi[ai_interactions]
    EMB[embeddings  HNSW]
    INBOX[editorial_inbox -> human accept -> domain write]
  end

  subgraph ENG["The four engines"]
    M[Matching]
    T[Trust]
    C[CTA]
    E[Endorsement]
  end

  Wr --> Tcount
  Wc --> Ttags
  We --> Tweight --> Taudit
  Wm --> Tstage --> Taudit
  Wc --> Tcap

  Tweight --> T
  Ntrust --> T
  T -->|priority_score denorm| CT2[(content / action_circles)]
  Nint --> M
  EMB --> M
  M -->|ranked feed| READ
  C -->|reads viewer x entity x badges| READ
  E --> We

  AIs --> INBOX --> Wc
  AIi -. telemetry .- AI
  CT2 --> READ

  READ -. revalidateTag + 30-60s poll .- USER
```

**Engine read/write matrix:**

| Engine          | READS                                                                                    | WRITES                                                                      | Sync?                                               | Hidden coupling                                                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Matching**    | `user_follows`, `user_interests`, `profiles.personas[]`, `localities.path`, `embeddings` | nothing (read-only)                                                         | request-time read; `user_interests` written by cron | **Reads `embeddings`, which is `editorial`-read RLS** (rls-matrix cl.21) → user-facing semantic feed must run as service / via a SECURITY-DEFINER fn, not as the viewer. Document the read path. |
| **Trust**       | `endorsements.weight` (+`formula_version`), `reactions`, recency                         | `user_trust_metrics`, denorm `priority_score` on `content`/`action_circles` | **cron + trigger**                                  | `priority_score` is denormalized on `content` but its column isn't in tables.md's `content` listing — implied, not specified.                                                                    |
| **CTA**         | `(personas, authority_credentials, entity, stage)` + `cta_overrides`                     | nothing                                                                     | request-time                                        | Code registry is source of truth; DB only overrides. Clean.                                                                                                                                      |
| **Endorsement** | `authority_credentials` × `domain_match`                                                 | `endorsements` (+ `audit_log` via trigger)                                  | sync write, trigger-computed weight                 | Weight server-computed; **client tampering blocked** (NT trust-integrity). Good.                                                                                                                 |

**Connective tissue (the parts not in the ERD):**

- **Denormalized counters** (`like_count`/`verify_count`/`comment_count`/`share_count`/`flag_count`
  on `content`; member/vote counts on circles/FRs) are trigger-maintained and are
  how feeds avoid `COUNT(*)` (flows §global). **Hidden coupling:** a `share` tap
  writes **both** a `reactions(kind=share)` row **and** a `share_events` row
  (flow 7) — two triggers can touch `share_count`. _Specify which trigger owns it_
  or you'll double-count.
- **`content.tags_cache`** is a denorm read-cache trigger-synced from `entity_tags`
  (tables.md cl.4) with a drift consistency test — good, but it's a second source
  of truth for tags.
- **Sync vs async seam:** writes + their integrity triggers are synchronous
  in-txn; scoring/projection is `pg_cron`; freshness to the client is
  `revalidateTag` + 30–60 s poll (pending-decisions: no realtime). **Doc conflict:**
  `roadmap.md` Phase 3 still says "Supabase Realtime activity stream inside
  Circles" — stale against the v2 no-realtime decision. Flag, don't action.

---

## 5 · Freeze-survival strategy (single Postgres)

**Extension seams — mostly well-placed, two gaps:**

- ✅ `metadata`/`extras jsonb` escape hatches sit on `localities`,
  `user_preferences`, `transactions`, `consent_receipts`, `crisis_events`,
  registries — the right places.
- ✅ Kind-discriminated registries (`certificates`, `consent_receipts`,
  `governance_bodies`, `webhook_events`) and the facet model (A3) are correctly
  centralised.
- ❌ **Seam MISSING (R2):** the polymorphic attachment `entity_type` enum is the
  single most-reused seam in the schema, and it's frozen too narrow. This is the
  highest-leverage fix — widening it now unlocks media/tags/comments/relations for
  every forward listable entity.
- ⚠ **Seam MISSING (R1):** `source_track_id`/`campaign_id` should follow the
  `ai_suggestions.intent_id` no-FK-uuid seam but don't.

**Versioning — good, two holes:**

- ✅ `formula_version` on `user_trust_metrics.score`, `endorsements.weight` (B3);
  `split_formula_version` on `revenue_share_agreements`.
- ❌ `sevaleader_profiles.score` has **no `formula_version`** — re-tuning the
  SevaLeader projection silently changes meaning with no provenance. Add it now.
- ⚠ `points_ledger` entries carry no rate-version; if earn/spend rates
  (system_config) change, historical points lose provenance. Minor — consider a
  `rate_version` column.

**Enums likely to need new values in 12 months:**

| Enum                         | Frozen as                   | Risk                                                                       | Verdict                           |
| ---------------------------- | --------------------------- | -------------------------------------------------------------------------- | --------------------------------- |
| `webhook_events.source`      | `razorpay\|bhashini` (2)    | NGO/partner donation webhooks (flow 21), MSG91/Resend receipts (flow 26)   | **Pre-widen or make `text`** (R5) |
| `subprojects.kind`           | 8 closed                    | pending-decisions.md _names_ `legal_action`/`procurement` as likely        | **Pre-widen now** (R5)            |
| `authority_credentials.kind` | 14 wide                     | agriculture/social-work absent; rural Patdi pilot will surface agriculture | **Add 2 values now** (R5)         |
| `events.visibility`          | `public\|members_only` (2)  | no "unlisted/by-link" state                                                | Watch; lookup if it churns        |
| `embeddings.subject_type`    | `content\|tag\|profile` (3) | "similar missions" needs `action_circle`                                   | **Pre-widen** (A5)                |
| `stakeholders.category`      | A–J letters                 | rigid legacy; new bucket = CHECK edit                                      | Watch                             |
| `localities.archetype`       | unspecified values          | new archetypes = CHECK edit if enum                                        | Make it a tag/text                |

**Indexes / pgvector / partitioning / caching:**

- ✅ pgvector: HNSW from day 1, dim frozen 768, per-`subject_type` partial indexes,
  model-swap = re-embed (A7). Strong.
- ✅ `auth_can_see` perf strategy (STABLE SECURITY DEFINER + partial indexes +
  denorm counters + authorize-parent-once) is well thought through (rls-matrix
  invariant 3).
- ⚠ **FK indexes** on child tables (cl.8/9/11/13: `subprojects.circle_id`,
  `milestones.subproject_id`, `tasks.*`, etc.) aren't enumerated. **Low
  freeze-impact** (new indexes always allowed) but a launch-perf punch-list.
- ❌ **Partitioning (R3):** the create-now partitioned set must be decided now —
  see §1. This is the _only_ physical layout that can't be added later additively.

---

## 6 · Roadmap-walk acceptance test

I re-walked freeze-checklist's 18 domains + cluster 23 against the **create-now
schema + frozen enums + FK seams**. Most land additively (classes E/A/C/J/W/F as
claimed). The exceptions are where R1/R2/R5 bite:

| Roadmap feature                                       | Claimed landing                                              | Verdict                                                                                                                                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Problems / Ideas / Stories / Inspirations / Comments  | E + A(`story_details`)                                       | ✅ Additive.                                                                                                                                                                          |
| `news` content type                                   | W (`content.type='news'`)                                    | ✅ Pre-included.                                                                                                                                                                      |
| Solution Template **DAG + agentic runs**              | A (6 tables)                                                 | ✅ Isolated forward; but heavy design (see §9).                                                                                                                                       |
| Action Circles, subprojects, multi-problem            | E                                                            | ✅                                                                                                                                                                                    |
| **Multi-circle rollup (`campaigns`)**                 | A                                                            | ❌ **R1b** — `action_circles.campaign_id` is a real FK to this forward table. Either campaigns must be create-now or `campaign_id` must be a no-FK uuid. **Freeze-break as written.** |
| Local Circles, meetups, Kendras                       | E + A                                                        | ✅                                                                                                                                                                                    |
| Events / Webinars / SevaThons / **Summits**           | E + A                                                        | ⚠ `summits` has **no table definition** in tables.md though it's referenced. Define or drop before freeze.                                                                            |
| **SwaVikas badge-on-certification**                   | A → E (`authority_credentials.source_track_id` "exists now") | ❌ **R1** — the column exists, but it's typed as a **real FK to forward `SwaVikas_tracks`**. The "exists now" claim is only true if it's a no-FK uuid. **Freeze-break as written.**   |
| SevaLeaders (filterable)                              | E (`entity_tags` facets)                                     | ✅ (sevaleader = `profile`, in the enum).                                                                                                                                             |
| Saathi pipeline / mandate / hours / governance / care | E + A                                                        | ✅ — best-modeled forward area.                                                                                                                                                       |
| **SevaShop listings (filterable) + media**            | A + E                                                        | ❌ **R2** — `sevashop_listing` is not in `entity_tags.entity_type` (filterability) or `media.entity_type` (storage-map says "cover via media"). **Freeze-break as written.**          |
| **Micro-grant receipts / Compass scans via media**    | A                                                            | ❌ **R2** — `micro_grant`, `compass_corpus_item` not in `media.entity_type`.                                                                                                          |
| Memberships / State Pass / **partner & NGO webhooks** | E                                                            | ⚠ **R5** — works for Razorpay; NGO/partner webhook idempotency needs `webhook_events.source` widened.                                                                                 |
| Crisis / distress classifier                          | E + W                                                        | ✅ (`distress_signal` pre-included).                                                                                                                                                  |
| Mediation / Care                                      | A                                                            | ✅ isolated.                                                                                                                                                                          |
| Awards / SevaThons / Money (cl.23)                    | A                                                            | ✅ isolated, single-level anti-MLM holds.                                                                                                                                             |
| DPDP consent/export/**erasure**                       | A (`consent_receipts`)                                       | ❌ **R4** — consent capture lands additively, but **erasure** of append-only `actor_id` references has no specified model and depends on frozen `ON DELETE` semantics.                |

**Net:** 4 features are freeze-breaks as written (the two R1 FKs, the R2
entity_type cluster, the R4 erasure seam), plus R5 webhook source. All are fixable
with decide-now schema edits before SQL. Everything else in the walk holds.

---

## 7 · Schema-level audit (punch-list, not prose)

**Naming / consistency (frozen for a year → fix now):**

- [ ] **`user_id` vs `profile_id`** for the same FK→profiles concept:
      `saathi_applications.applicant_user_id`/`mentor_user_id`, awards `*_user_id` vs
      `subprojects.lead_profile_id`, `action_circle_members.profile_id`. **Standardise.**
- [ ] **Six polymorphic `(type,id)` naming styles**: `entity_*` (attachments),
      `commentable_*` (comments), `subject_*` (embeddings/certificates), `claimable_*`
      (claims), `from_*/to_*` (entity*relations), `source_entity*\_` (ai\_\_). Document the
      divergence or unify.
- [ ] **Actor column sprawl**: `author_id`/`created_by`/`added_by`/`reporter_id`/
      `requester_id`/`recorded_by`/`declared_by`/`host_id`. No uniform `created_by` →
      "all rows user X created" needs a UNION. Decide a convention.

**Audit fields / soft-delete:**

- [ ] Soft-delete is **not uniform**: `content` uses `deleted_at`; `comments`/
      `feature_request_comments` use `moderation_state='removed'`. Two mechanisms.
      Declare per-table which applies.
- [ ] `updated_at` convention is "every table" but append-only tables (`audit_log`,
      `reactions`, `endorsements`, `revisions`, `stage_transitions`, `share_events`)
      shouldn't have it — note the exception list.

**Missing / mis-cardinality / mis-located:**

- [ ] **`referral_clickthroughs`** (renamed from `story_to_vastra_clickthroughs`,
      migration-map row 34) — **no entry in tables.md or rls-matrix.** A "kept" table
      with no home. Fate column says KEEP, notes say RENAME — reconcile.
- [ ] **`summits`** — referenced (freeze-checklist cl.6, rls-matrix cl.19–22) but
      **no table definition.** Define or drop.
- [ ] **`content.priority_score`** (Trust Engine denorm target, per erd.md
      §"engines") — not listed among `content` columns. Add explicitly.
- [ ] FK indexes for cl.8/9/11/13 child tables not enumerated (low freeze-impact;
      perf).
- [ ] `seva_hours_ledger.redemption_id (nullable)` — FK target unspecified; if it
      points at a forward `redemptions` table, that's another R1.

**FK semantics (frozen, unspecified — R4):**

- [ ] `ON DELETE`/`ON UPDATE` for **every** FK is unspecified. Decide CASCADE vs
      SET NULL vs RESTRICT now — esp. `action_circle → subprojects/milestones/tasks/members`,
      and every `actor_id`/`user_id → profiles` (erasure).

**RLS coverage (rule 1):**

- ✅ Every create-now table maps to ≥1 negative test (rls-matrix coverage rule);
  polymorphic visibility (NT-0a/0b), AI-no-write, append-only, non-custody, PII
  negatives are all present and sharp.
- [ ] Gaps follow the missing-table gaps: no RLS row for `referral_clickthroughs`
      or `summits`.
- [ ] Cluster-23 + grouped on-ship clusters are "intent only" — acceptable under
      core-freeze (negatives ship with the feature PR), but `claims`/`points_ledger`/
      `partner_payouts` touch money/identity early — promote their negatives to the
      create-now baseline if they're create-now.

**PII (rule 10):**

- [ ] **`redact_pan_last4`** — needed by `youth_payouts`/`partner_payouts` (both
      claim "`_safe` masks pan") but **not in cluster 0's fn list**.
- [ ] **`coarsen_geo()`** — the "coarsen/jitter precise geo" rule (C7) has no named,
      tested function; it's described as behavior. Make it a function like `redact_*`.
- [ ] **`invites_safe` view** — `invites.target_contact` is phone/email PII; only
      "redacted in logs" is mentioned (flow 13), no `_safe` view or `redact_*`.
- [ ] Confirm `bank_account_last4` (CLAUDE.md rule 10) is genuinely unused in v2
      (non-custody) — if so, fine; note it.

---

## 8 · Risk & complexity register

| Risk                                                                                          |            Likelihood             |                                    Freeze impact                                    | Mitigation                                                                               |  Do now?   |
| --------------------------------------------------------------------------------------------- | :-------------------------------: | :---------------------------------------------------------------------------------: | ---------------------------------------------------------------------------------------- | :--------: |
| **R1** create-now FK to forward table (`source_track_id`, `campaign_id`)                      |  **Certain** if built as written  |                   **High** — forces banned `ALTER ADD CONSTRAINT`                   | No-FK uuid (or pre-create targets)                                                       |  **YES**   |
| **R2** attachment `entity_type` enum too narrow for forward entities                          |             **High**              |             **High** — CHECK edit to ship SevaShop/Compass/micro-grants             | Pre-widen the canonical enum now                                                         |  **YES**   |
| **R3** only `audit_log` partitioned; scale plan needs more                                    |        **Medium** (at 10×)        |                  **High** — converting populated table = migration                  | Partition the high-volume set at freeze                                                  |  **YES**   |
| **R4** unspecified `ON DELETE` + DPDP erasure vs append-only `actor_id`                       | **High** (DPDP request will come) |                         **Med-High** — frozen FK semantics                          | Decide ON DELETE per FK + tombstone model                                                |  **YES**   |
| **R5** churn-prone enums under-enumerated                                                     |             **High**              |                         **Med** — CHECK edit per new value                          | Pre-widen `webhook_events.source`, `subprojects.kind`, badges, `embeddings.subject_type` |  **YES**   |
| Endorsement revoke semantics ambiguous (new-row vs update-in-place) + **no stated PK/unique** |            **Medium**             | **Med** — PK is frozen; blocks grant→revoke→regrant if unique on (entity,user,kind) | Lock the revoke model + PK now                                                           |  **YES**   |
| `organizations`↔`stakeholders` duplication; same NGO doubly-claimable                         |            **Medium**             |                           **Low** (additive view fixable)                           | ✅ RESOLVED — merged into one `stakeholders` entity (E1, 22 May 2026)                    |    Soon    |
| Cutover B3 (`type→layer`, lat/lng→geo) judgment-call migration on 12 pilots                   |            **Medium**             |                                  n/a (pre-freeze)                                   | Dry-run on Test; the B3 zero-count asserts are good                                      | At cutover |
| `share_count` double-increment (reactions + share_events)                                     |              **Low**              |                                       **Low**                                       | Specify counter ownership                                                                |    Soon    |
| Count/doc drift (cl.18 15-vs-12; rows sum ≠ 131; stale roadmap.md)                            |            **Certain**            |                             **Low** (integrity signal)                              | Reconcile counts; mark roadmap.md stale                                                  |    Soon    |
| `[fwd]` table _shapes_ treated as frozen contracts                                            |            **Medium**             |                                       **Low**                                       | Mark `[fwd]` shapes non-binding (see §9)                                                 |    Soon    |

---

## 9 · Simplification recommendations

The headline reframe: **this blueprint is not over-engineered at the table-count
level for what actually gets built.** Core-freeze means the ~50 `[fwd]` tables cost
nothing at freeze — only the ~36 create-now tables are real. So "120 tables for a
single tenant" overstates the load; the _built_ surface year-one is lean and
reasonable.

The over-engineering is in **design effort and pre-commitment**, not row count:

1. **Mark `[fwd]` table _shapes_ as non-binding.** The DAG executor (cl.4/19:
   `solution_template_steps/edges/step_types` + `solution_runs/run_steps/assignments`
   — 6 tables), the P-P-N-C governance overlay (7 tables), `compass_*` (3), awards
   (8) are detailed designs for far-future features. Under core-freeze they're
   created on-ship, so their shapes _will_ and _should_ evolve. **Recommendation:**
   state explicitly that only create-now shapes are frozen; `[fwd]` shapes are
   directional. This removes the temptation to treat 131 tables as a frozen
   contract and lets you cut design effort on the speculative 50.
2. **Reconsider a few create-now tables → on-ship** (shrinks the truly-frozen set):
   - `planning_regions` + `locality_planning_regions` (ADR 005, metro overlays) —
     pilots are mostly rural/small-town; MMR/BMRDA overlays aren't year-one-critical.
     **Defer to on-ship.**
   - `embeddings` — pending-decisions revisits search at >10k problems; A7 locks it
     create-now but it's an _isolated_ table (polymorphic, no FK from existing).
     Could be on-ship without freeze cost. (A7 is LOCKED — surface in §10, don't
     override.)
   - `impact_metrics` / `retrospectives` — missions (P3) and stories (P4) are later;
     could be on-ship.
3. **Sharpen `organizations` vs `stakeholders`.** Two tables with overlapping `kind`
   enums and a nullable `stakeholders.org_id` link, both independently claimable
   (consent-and-dpdp §9) → the same NGO can exist as two placeholder rows. Either
   merge (one entity, an `is_billable_account` flag) or document the boundary
   crisply (directory entry vs members+billing account). Bias: keep two only if
   billing/membership genuinely needs a separate identity.
4. **Collapse redundant period enums.** `membership_tiers` has both `billing_period`
   (`month\|year\|lifetime\|one_time`) and `cadence` (`free\|monthly\|annual`) —
   overlapping. One column.

**Do NOT simplify** (these earn their keep): the polymorphic attachment core,
config/threshold tables, `formula_version`, `*_i18n` sidecars, the
two-circle-family split (A2). Cutting any of these would cost a hard rule or a
freeze guarantee.

---

## 10 · Reconciliation note (for founder ruling — nothing edited)

| #   | Conflict                                                                                                               | Cost of keeping                                                                  | Cost of changing                                                                     | Recommendation                                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **R1** vs freeze-checklist "Freeze exceptions: none" + decisions B1 (`campaigns` forward) / A4 (`source_track_id` FK)  | A guaranteed future `ALTER ADD CONSTRAINT` the blueprint elsewhere forbids       | Trivial: type two columns as no-FK uuid (or create 2 tables now)                     | **Change.** Make `campaign_id` + `source_track_id` no-FK uuids, matching the `ai_suggestions.intent_id` discipline already chosen. Doesn't touch any locked decision. |
| 2   | **R2** vs decisions C6/A3 (closed `entity_type` enum)                                                                  | SevaShop/Compass/micro-grants can't use media/tags/comments without a CHECK edit | Enumerate ~8 more entity types now (pure addition, the doc's own "freeze wide" rule) | **Change.** Widen the canonical attachment `entity_type` set now. Fully consistent with A3's "freeze enums wide."                                                     |
| 3   | **A4** (badges closed at 14) vs pending-decisions.md (names agriculture/social-work as likely; rural Patdi pilot)      | First rural agriculture credential = CHECK edit                                  | Add `verified_agriculturist`, `verified_social_worker` now                           | **Surface for ruling.** A4 is LOCKED; recommend adding 2 values within the locked "freeze-wide" intent — founder decides.                                             |
| 4   | **A7** (pgvector create-now) vs pending-decisions search default (revisit at >10k problems)                            | Slightly ahead of need; one isolated table + HNSW build cost                     | Defer table to on-ship                                                               | **Keep A7 locked** (cost is low, security surface stays unified). But **widen `embeddings.subject_type`** now (A5) so "similar missions" lands additively.            |
| 5   | **Subproject taxonomy** (pending-decisions default = closed enum) vs its own named risk (`legal_action`/`procurement`) | Othered subprojects until an ALTER                                               | Pre-widen the enum now                                                               | **Surface for ruling.** Default says closed; recommend pre-widening since the doc itself names the likely additions.                                                  |
| 6   | Endorsement revoke = "new row" (decisions, flow 14) vs "set `revoked_at`" (rls-matrix UPDATE) — and **no stated PK**   | Ambiguity locks into whichever is built; affects regrant-after-revoke            | Decide now (cheap pre-SQL)                                                           | **Resolve before freeze.** If grant/revoke history is wanted, PK can't be `unique(entity,user,kind)`; if update-in-place, drop the "append-only/new row" language.    |
| 7   | `events.visibility` (2-value) vs the C1 "one lifecycle vocabulary" goal (overview §1 flagged this exact divergence)    | A divergence set out to be removed is retained                                   | Accept as a deliberate "audience axis" exception                                     | **Keep, but document** it as an intentional exception so it isn't re-flagged later.                                                                                   |
| 8   | `roadmap.md` (Apr, 7-phase, "Supabase Realtime in Circles") vs v2 no-realtime + blueprint-chapter roadmap              | Reader confusion about the authoritative roadmap                                 | Mark roadmap.md stale / point to freeze-checklist                                    | **Doc hygiene** — flag roadmap.md as superseded; freeze-checklist is authoritative.                                                                                   |

**Two unflagged contradictions, not picked silently:**

- **Cluster 18 table count:** heading "**15**" vs summary "**12**" vs my count
  "**~16**"; and the summary rows sum to **~171** against a stated total of
  **~131**. The catalog's own counts don't reconcile — not freeze-breaking, but it
  undercuts the "everything is modelled" claim. Reconcile before approval.
- **`migration-map.md` row 34 `story_to_vastra_clickthroughs`:** **Fate = KEEP** but
  **Notes = RENAME → `referral_clickthroughs`**, and the renamed table appears in
  **neither** tables.md nor rls-matrix. Pick one fate and give it a home (or an
  explicit drop).

---

**Bottom line:** the structural bets (A1–A8), the config/version seams, and the
RLS/PII discipline are freeze-grade. The freeze fails _only_ at four concrete seams
on the create-now surface — R1 (two FK columns), R2 (one enum), R3 (partition set),
R4 (ON DELETE + erasure) — each a decide-now edit, none requiring a locked decision
to reopen. Fix those four, reconcile the counts and the two orphan tables, and
**freeze with confidence.**

---

## Addendum — second independent review pass (22 May 2026)

> A second adversarial pass (separate session) independently re-derived this
> review and **reproduced all five ranked risks R1–R5 from scratch** — strong
> corroboration that they are real, not artifacts of one pass. It surfaced five
> items not in the body above, recorded here as deltas, each tagged to the
> section it refines. Merge into the body at will; nothing above is retracted.

**D1 · `ai_suggestions.kind` belongs in R5 — arguably its worst case.** R5 / §5
list `webhook_events.source`, `subprojects.kind`, `authority_credentials.kind`,
`embeddings.subject_type` but **omit `ai_suggestions.kind`** (~18 values, frozen
CHECK, tables.md cl.21). It is the **highest-velocity enum in the schema** —
every new AI surface needs a value, and year-2 surfaces (grievance-triage,
scheme-match, grant-screening, mediation-suggest) are foreseeable. Strongest
lookup-table / soft-allowlist candidate of the set. → refines §1 R5, §5 enum
table; add a §10 reconciliation row (DEFAULT, not locked — founder rules on
lookup-vs-enum).

**D2 · Hard rule 7 ("one table + its RLS + its UI per PR") vs the ~36-table
cutover.** migration-map Part 5 reads as a single Phase-C cutover creating ~36
tables + RLS + backfills at once — structurally at odds with CLAUDE.md hard rule 7. Legitimate as a clean-slate exception, but it must be an **explicit
founder-blessed waiver** recorded in the runbook, not glossed. → new §10
reconciliation row + §8 risk-register row (process risk, not schema).

**D3 · Narrow R3's partition-at-freeze set.** R3 proposes partitioning eight
tables at freeze; for a solo builder at 12-pilot scale that over-provisions ops
complexity carried for a year. Recommend partitioning only the append-only,
monotonic-growth tables now — **`audit_log` + `ai_interactions` +
`share_events`** — and treating `reactions` (mutable/toggled), `notifications`
(pruned by `read_at`), and `points_ledger`/`seva_hours_ledger` (low year-one
volume) as explicit 10×-scale **revisit triggers** rather than partitioning them
speculatively. Agrees with R3's "decide now"; disputes its scope. → refines §1
R3, §5 partitioning.

**D4 · Missing negative test — soft-deleted parent.** NT-0a/0b cover _private /
hidden_ parents but not a _soft-deleted_ one. Add an NT asserting
`auth_can_see('content', id)` returns false when `content.deleted_at` is set, so
a soft-deleted problem's reactions / comments / media disappear with it. → adds
to §7 RLS punch-list.

**D5 · `stakeholders.category` (A–J letters) is vestigial — fold into the
unified taxonomy.** §5 marks it "watch"; going further, a private letter enum
directly contradicts A3's "one filter mechanism." It should be
`entity_tags` / `categories` like every other listable facet. → strengthens
§5 enum table and §9 simplification.

**Otherwise confirmed.** The second pass independently validates §1–§10,
including the verdict (**Yes-with-fixes**), the R1/R2 freeze-breaks, the
`summits` / `referral_clickthroughs` orphan tables, and the count drift (root
cause pinned: **all 13 cluster-23 tables are absent from migration-map Part 3**,
the authoritative create-now-vs-on-ship ledger — so the timing of money/identity
tables `claims` / `points_ledger` / `partner_payouts` is unassigned).

---

## Resolution log — fixes applied to the blueprint (22 May 2026)

> Applied per founder direction ("continue as per your recommendation"). All
> edits are **pre-SQL doc changes** to the DRAFT blueprint, reversible until
> founder approval → Phase C. Each is traceable by the inline "R# fix
> 22 May 2026" tags in the catalog.

| Item                                        | Status      | Where applied                                                                                                                                                                           |
| ------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **R1** create-now→forward FKs               | ✅ FIXED    | `authority_credentials.source_track_id` + `action_circles.campaign_id` demoted to no-FK uuid (tables.md, decisions A4/B1, erd.md, migration-map note)                                   |
| **R2** attachment `entity_type` too narrow  | ✅ FIXED    | canonical set frozen wide (tables.md Conventions + decisions C6); `media` / `endorsements` / `comments` subsets widened; `embeddings.subject_type` += `action_circle`                   |
| **R4** `ON DELETE` + DPDP erasure           | ✅ FIXED    | per-category `ON DELETE` policy + pseudonymise/tombstone erasure model added to tables.md Conventions                                                                                   |
| **R5** churn enums                          | ✅ FIXED    | `ai_suggestions.kind` (+5, ~23), `webhook_events.source` (+3), `subprojects.kind` (+2), `authority_credentials.kind` (14→16), `embeddings.subject_type` (+1); pending-decisions updated |
| Orphan tables                               | ✅ FIXED    | `summits` defined (cl.20); `categories_i18n` (cl.6) + `referral_clickthroughs` (cl.5) cataloged + RLS row                                                                               |
| Count drift                                 | ✅ FIXED    | cluster 23 placed in migration-map Part 3c; tables.md totals + approximation note                                                                                                       |
| `sevaleader_profiles.score` versioning      | ✅ FIXED    | `formula_version` added (parity with trust score)                                                                                                                                       |
| PII fns                                     | ✅ FIXED    | `redact_pan_last4` + `coarsen_geo` added (cl.0)                                                                                                                                         |
| **R3** partition set                        | ◐ PARTIAL   | `ai_interactions` + `share_events` declared partitioned-at-freeze (narrowed per D3); `reactions`/`notifications`/ledgers left as 10×-scale revisit triggers                             |
| **D1** `ai_suggestions.kind` lookup vs enum | ✅ RESOLVED | founder ruled **lookup table** (22 May 2026); `ai_suggestion_kinds` added, `kind` is soft-allowlist text                                                                                |
| **D2** hard-rule-7 cutover waiver           | ✅ RESOLVED | founder **approved scoped waiver** (22 May 2026); recorded in runbook.md + CLAUDE.md pointer; HR1/HR10 not waived, HR7 resumes after cutover                                            |
| **D5** `stakeholders.category` → taxonomy   | ✅ RESOLVED | founder chose **keep + also tag** (22 May 2026); `category` retained as legacy mirror; stakeholders also filter via `entity_tags` (additive backfill B10)                               |

**Net:** every freeze-BREAKER (R1, R2, R4) and the R5 enums are now closed in
the blueprint. Re-running the §6 acceptance walk against the edited docs, the
four former ❌ rows (campaigns R1b, SwaVikas-badge R1, SevaShop/Compass/
micro-grant R2, webhook R5) now land additively — **no R1/R2/R5 freeze-break
remains.** All three founder-ruling items are now **resolved and applied**
(22 May 2026): **D1** → `ai_suggestions.kind` lookup table; **D2** → scoped
HR7 cutover waiver (runbook.md); **D5** → `stakeholders.category` keep + also
tag. **The blueprint is locked — ready for founder approval → Phase C.**

---

## Actor & structure model — applied (22 May 2026, [decisions Part E](decisions.md))

A follow-on founder session refined the **draft** model before freeze (revises
draft/forward tables only; no locked A1–A8 overridden). Applied across
tables.md / decisions.md / erd.md / migration-map.md / rls-matrix.md:

- **E1 — merged `organizations` → `stakeholders`** (+ `is_account`,
  `stakeholder_members` ← org_members; every `*_org_id`/`ngo_id` → stakeholders).
  **Resolves the §9 / risk-register `organizations`↔`stakeholders` duplication.**
- **E2** — "Solver" = a union view + polymorphic `actor ∈ {profile, stakeholder}`;
  identity stays two typed tables (people vs entities).
- **E3 — `content_stakeholders` → `entity_stakeholders`** (polymorphic
  `content|action_circle`; +`funder`) — institutions/offices attach to Missions &
  Action Circles directly, not just Problems.
- **E4 — `office_holders`** (new [fwd]): rotation-aware, term-bounded position
  tenures; `stakeholders.kind += office`. Append-only succession, ≤1 active/office,
  `term @> date`.
- **E5 — `campaigns` → `missions`** (first-class strategic parent,
  National/State/District `scope_layer`); `action_circles.mission_id` (no-FK uuid);
  P-P-N-C governance moved onto `missions`. **Revises B1; A2 untouched.** "Action
  Circle" is the sole execution-unit name.
- **E6** — `tasks.circle_id` (flat-task PM); funder canonicalised (drop member
  role `funder` → `fund_committed` endorsement + `donation_referrals`).

**Freeze-safe:** all are pre-freeze edits to draft/forward tables — `organizations`
was unshipped, `campaigns`/`office_holders` are forward, `mission_id` is a no-FK
uuid. Net table count unchanged (−organizations +office_holders). **Outstanding
doc cascade (non-schema, not freeze-blocking):** retire "Mission Circle" /
"Mission Action Circle" wording in CLAUDE.md north-star + architecture-three-layer

- journeys.
