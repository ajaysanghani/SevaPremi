# SevaPremi v2 database — ERD

> **Status:** DRAFT blueprint — awaiting founder approval. · **Date:** 21 May 2026
>
> Companion to [overview](overview.md), [decisions](decisions.md),
> [tables](tables.md). One mega-diagram of ~120 tables is unreadable, so
> this is a **cluster map** + **per-cluster** ER diagrams. Column-level
> detail lives in [tables](tables.md); cardinality and FKs live here.

Legend: `||--o{` one-to-many · `||--||` one-to-one · `}o--o{` many-to-many
(via a join table) · `||--o|` one-to-zero-or-one (typed sidecar).
**[fwd]** in [tables](tables.md) marks forward tables created **additively
when their feature ships** (core-freeze) — not on day 1.

---

## 0. Cluster map

```mermaid
flowchart TB
  subgraph IDENTITY["1 · Identity & prefs"]
    profiles
    organizations
    user_preferences
    user_follows
  end
  subgraph TRUST["2 · Authority & trust"]
    authority_credentials
    endorsements
    user_trust_metrics
    platform_roles
  end
  subgraph LOC["3 · Location"]
    localities
    planning_regions
  end
  subgraph CONTENT["4–6 · Content core, attachments, taxonomy"]
    content
    details["*_details sidecars"]
    attach["media / reactions / comments / flags / relations / revisions"]
    tags
    entity_tags
    categories
  end
  subgraph STK["7 · Stakeholders"]
    stakeholders
  end
  subgraph CIRCLES["8–10 · Circles & events"]
    action_circles
    local_circles
    events
  end
  subgraph LEARN["11–13 · Learning, SevaLeaders, Saathi"]
    SwaVikas_tracks
    sevaleader_profiles
    saathi_assignments
  end
  subgraph HELP["14–16 · Help, Crisis, Mediation"]
    help_articles
    crisis_events
    mediation_cases
  end
  subgraph MONEY["17–18 · Money & commerce"]
    membership_tiers
    transactions
    donation_referrals
    sevashop_listings
  end
  subgraph MEDIA["19–20 · Media/voice & awards"]
    conversations
    editorial_inbox
    awards
  end
  subgraph AIOPS["21–22 · AI, observability, config"]
    ai_suggestions
    ai_interactions
    embeddings
    audit_log
    system_config
  end

  IDENTITY --> CONTENT
  IDENTITY --> TRUST
  LOC --> CONTENT
  LOC --> CIRCLES
  LOC --> STK
  CONTENT --> CIRCLES
  CONTENT --> TRUST
  STK --> CONTENT
  CIRCLES --> MONEY
  CONTENT --> MEDIA
  IDENTITY --> LEARN
  CONTENT --> AIOPS
  TRUST --> LEARN
  MONEY --> MEDIA
```

The cross-cutting clusters (4–6 attachments/taxonomy, 21 AI/obs, 22 config)
attach to almost everything; arrows are elided to keep the map legible.

---

## 1. Identity & preferences

```mermaid
erDiagram
  auth_users ||--|| profiles : "1:1"
  profiles ||--o{ profiles_i18n : "bio translations"
  profiles ||--o| user_preferences : "settings"
  profiles ||--o| user_interests : "computed nightly"
  profiles ||--o{ user_follows : follows
  profiles ||--o{ stakeholder_members : "member of"
  stakeholders ||--o{ stakeholder_members : "has [E1]"
  profiles ||--o{ invites : "sent"
  profiles ||--o{ digest_subscriptions : "subscribes"
  profiles ||--o{ consent_receipts : "grants"
  profiles ||--o| guardian : "under-18 guardian"
  localities ||--o{ profiles : "primary_locality"
  profiles {
    uuid id PK "= auth.users.id"
    text username "citext unique"
    text[] personas
    uuid primary_locality_id FK
    bool is_under_18
    uuid guardian_id FK
    bool identity_suppressed
    jsonb consent_jsonb
  }
  user_follows {
    uuid follower_id FK
    text entity_type "locality|tag|action_circle|local_circle|profile|planning_region"
    uuid entity_id
  }
```

## 2. Authority, roles & trust

```mermaid
erDiagram
  profiles ||--o{ authority_credentials : holds
  profiles ||--o{ platform_roles : "granted"
  profiles ||--o| user_trust_metrics : "computed nightly"
  profiles ||--o{ endorsements : grants
  endorsements }o--|| content : "on (entity)"
  endorsements }o--o| action_circles : "on (entity)"
  authority_credentials ||--o{ endorsements : "weights via scope"
  SwaVikas_tracks ||..o{ authority_credentials : "source_track (app-link, no FK)"
  profiles ||--o{ outcome_verifications : verifies
  authority_credentials {
    uuid id PK
    uuid user_id FK
    text kind "closed enum (16)"
    text scope "domain"
    text evidence_bucket
    text evidence_key
    uuid source_track_id "SwaVikas (app-link, no FK)"
    timestamptz verified_at
    timestamptz revoked_at
    timestamptz expires_at
  }
  endorsements {
    uuid id PK
    text entity_type
    uuid entity_id
    uuid user_id FK
    text kind "validate|verify_local|amplify|fund_committed"
    numeric weight
    int formula_version
    timestamptz granted_at
    timestamptz revoked_at
  }
```

## 3. Location

```mermaid
erDiagram
  localities ||--o{ localities : "parent_id (tree)"
  localities ||--o{ localities_i18n : "name translations"
  localities ||--o{ locality_relations : "DAG (also_in/services)"
  localities ||--o{ locality_planning_regions : "overlaps"
  planning_regions ||--o{ locality_planning_regions : includes
  localities ||--o| locality_saturation_metrics : "computed"
  locality_disambiguations }o--|| localities : "resolves to"
  localities {
    uuid id PK
    text layer "9-value enum"
    uuid parent_id FK
    text[] path
    text canonical_url_path UK
    text lgd_code UK
    text[] aliases
    text[] pincodes
    smallint osm_admin_level
    geography center
    geography boundary
  }
  planning_regions {
    uuid id PK
    text slug UK
    text authority
    bool cross_border
    geography geom
  }
```

## 4. Content core + sidecars

```mermaid
erDiagram
  profiles ||--o{ content : authors
  localities ||--o{ content : "located in"
  categories ||--o{ content : classifies
  content ||--o{ content_i18n : "title/body per locale"
  content ||--o| problem_details : "type=problem"
  content ||--o| idea_details : "type=idea"
  content ||--o| solution_details : "type=solution_template"
  content ||--o| story_details : "type=story"
  content ||--o| inspiration_details : "type=inspiration"
  content ||--o{ content_duplicate_suggestions : "dedup"
  content ||--o| content : "canonical_content_id (merge)"
  solution_details ||--o{ solution_template_steps : "DAG nodes [fwd]"
  solution_template_steps ||--o{ solution_template_edges : "DAG edges [fwd]"
  solution_details ||--o{ solution_runs : "executions [fwd]"
  solution_runs ||--o{ solution_run_steps : steps
  content {
    uuid id PK
    text type "problem|idea|solution_template|story|inspiration|news"
    text slug UK
    uuid author_id FK
    uuid locality_id FK
    uuid category_id FK
    text visibility "public|unlisted|private"
    text moderation_state "visible|under_review|hidden|removed"
    text current_stage "north-star stage"
    timestamptz stage_entered_at
    uuid canonical_content_id FK
    bool is_editorial
    int like_count
    int verify_count
    int comment_count
  }
```

## 5. Cross-cutting attachments (polymorphic over a closed entity set)

```mermaid
erDiagram
  content ||--o{ media : "attached"
  content ||--o{ reactions : "like/verify/save/share"
  content ||--o{ comments : "flat + 1 reply"
  content ||--o{ flags : "private reports"
  content ||--o{ moderation_actions : "audit"
  content ||--o{ revisions : "edit history"
  content ||--o{ entity_relations : "causes/duplicate_of/related_to"
  content ||--o{ entity_tags : "tagged"
  content ||--o{ share_events : "shares"
  comments ||--o| comments : "parent (1 level)"
  share_events ||--o| share_attributions : "ref chain"
  reactions {
    text entity_type
    uuid entity_id
    uuid user_id FK
    text kind "like|verify|save|share"
  }
  comments {
    uuid id PK
    text commentable_type
    uuid commentable_id
    uuid author_id FK
    uuid parent_comment_id FK
    text moderation_state
  }
```

## 6. Taxonomy & facets

```mermaid
erDiagram
  tags ||--o{ tags_i18n : "labels per locale"
  tags ||--o{ entity_tags : "applied to"
  tags ||--o| tags : "replaces_with (alias chain)"
  categories ||--o{ categories : "parent (hierarchy)"
  categories ||--o| category_meta : "sensitivity"
  categories ||--o{ content : classifies
  tags {
    uuid id PK
    text slug UK
    text category "sector|cause|skill|locality_type|..."
    text status "active|suggested|deprecated"
    int usage_count
  }
  entity_tags {
    text entity_type
    uuid entity_id
    uuid tag_id FK
    uuid added_by FK
  }
```

## 7. Stakeholders

```mermaid
erDiagram
  stakeholders ||--o{ entity_stakeholders : "linked to content/circle [E3]"
  content ||--o{ entity_stakeholders : "has stakeholders"
  action_circles ||--o{ entity_stakeholders : "has stakeholders [E3]"
  localities ||--o{ stakeholders : "jurisdiction"
  stakeholders ||--o{ stakeholder_members : "members [E1]"
  stakeholders ||--o{ office_holders : "office held via tenure [E4]"
  profiles ||--o{ office_holders : "holds office"
  government_schemes ||--o{ content_schemes : "relevant to"
  content ||--o{ content_schemes : "cites schemes [fwd]"
  entity_stakeholders {
    text entity_type "content|action_circle"
    uuid entity_id
    uuid stakeholder_id FK
    text relation "responsible|contributor|affected|supporter|funder"
  }
  office_holders {
    uuid office_id FK "stakeholders kind=office"
    uuid holder_profile_id FK "nullable"
    daterange term
    text status "active|ended|vacant|interim"
  }
  stakeholders {
    uuid id PK
    text slug UK
    text kind "govt_body|ngo|...|office|other [E1/E4]"
    bool is_account "E1"
    text jurisdiction_layer "9-value"
    uuid locality_id FK
    bool verified
  }
```

## 8. Action Circles (project management / missions)

```mermaid
erDiagram
  action_circles ||--o{ action_circle_members : has
  action_circles ||--o{ action_circle_problems : "addresses (M:N)"
  content ||--o{ action_circle_problems : "problem"
  action_circles ||--o| solution_anchor : "anchored to solution_template"
  action_circles ||--o{ subprojects : "has (8 kinds)"
  subprojects ||--o{ milestones : has
  milestones ||--o{ tasks : has
  action_circles ||--o{ circle_obstacles : logs
  action_circles ||--o{ impact_metrics : measures
  action_circles ||--o{ stage_transitions : "stage log"
  missions ||--o| mission_governance : "P-P-N-C overlay [fwd, E5]"
  mission_governance ||--o{ ppnc_participation : tracks
  missions ||..o{ action_circles : "mission_id app-link, no FK [E5]"
  action_circles {
    uuid id PK
    text slug UK
    uuid anchor_solution_id FK "nullable"
    uuid locality_id FK
    text status "draft|recruiting|running|completed|archived|stalled"
    int changeleader_count "<=3 trigger"
  }
  subprojects {
    uuid id PK
    uuid circle_id FK
    text kind "research|funding|events|promotion|outreach|advocacy|monitoring|other"
    uuid lead_profile_id FK
  }
```

## 9. Local Circles & SevaMilan

```mermaid
erDiagram
  local_circles ||--o{ local_circle_members : has
  local_circles ||--o{ local_circle_meetups : hosts
  local_circle_meetups ||--o{ local_circle_meetup_rsvps : "RSVPs"
  local_circle_meetups }o--o| meeting_places : "at"
  localities ||--o{ local_circles : "in"
  localities ||--o{ kendras : "anchored at [fwd]"
  kendras ||--o{ kendra_activation_criteria : "criteria [fwd]"
  local_circles {
    uuid id PK
    text slug UK
    uuid locality_id FK
    int membership_fee_paise "default 36500"
    uuid host_profile_id FK
  }
  local_circle_meetups {
    uuid id PK
    uuid local_circle_id FK
    timestamptz starts_at
    uuid meeting_place_id FK
    text recurrence_rule
  }
```

## 10. Events (standalone gatherings)

```mermaid
erDiagram
  events ||--o{ event_rsvps : "RSVPs"
  localities ||--o{ events : "in"
  events }o--o| action_circles : "linked_circle [polymorphic]"
  events }o--o| local_circles : "linked_circle [polymorphic]"
  events ||--o| sevathons : "sevathon subtype [fwd]"
  sevathons ||--o{ sevathon_participants : "[fwd]"
  sevathons ||--o{ sevathon_outputs : "[fwd]"
  events {
    uuid id PK
    text slug UK
    uuid locality_id FK
    text linked_circle_type "action_circle|local_circle|null"
    uuid linked_circle_id
    text status "scheduled|cancelled|completed"
  }
```

## 11–13. Learning, SevaLeaders, Saathi

```mermaid
erDiagram
  SwaVikas_tracks ||--o{ SwaVikas_modules : "has [fwd]"
  SwaVikas_tracks ||--o{ SwaVikas_enrolments : "[fwd]"
  SwaVikas_enrolments ||--o{ SwaVikas_completions : "[fwd]"
  SwaVikas_enrolments ||--o| certificates : "issues"
  profiles ||--o| sevaleader_profiles : "projection (nightly)"
  profiles ||--o{ saathi_interest_signals : "expressed"
  profiles ||--o| saathi_applications : "applied (PII)"
  saathi_applications ||--o| certificates : "offer + completion"
  profiles ||--o{ saathi_assignments : "mandate (scope x role x term)"
  localities ||--o{ saathi_assignments : "at layer"
  profiles ||--o{ seva_hours_ledger : earns
  governance_bodies ||--o{ governance_body_members : seats
  saathi_assignments {
    uuid id PK
    uuid profile_id FK
    uuid locality_id FK
    text scope_layer "9-value"
    text role "derived: Saathi|Kendra Anchor|Steward|..."
    text custody_kind "locality_steward|solution_steward|null"
    daterange term
  }
  certificates {
    uuid id PK
    text kind "saathi|SwaVikas_certification|..."
    text subject_type
    uuid subject_id
    text serial UK
    text pdf_bucket
    text pdf_key
    text verify_code UK
  }
```

## 14–16. Help, Crisis, Mediation

```mermaid
erDiagram
  help_articles ||--o{ help_articles : "related_slugs"
  feature_requests ||--o{ feature_request_votes : "voted"
  feature_requests ||--o{ feature_request_comments : "commented"
  profiles ||--o{ feature_requests : requests
  localities ||--o{ crisis_events : "in"
  crisis_events ||--o{ crisis_helplines : "lists"
  mediation_cases }o--o{ profiles : "parties [fwd, PII]"
  help_articles {
    text slug PK
    text locale PK
    text[] persona_tags
    timestamptz published_at
  }
  mediation_cases {
    uuid id PK
    text tier "peer|editorial|elders"
    uuid mediator_id FK
    text status
  }
```

## 17–18. Monetization & commerce (non-custody)

```mermaid
erDiagram
  membership_tiers ||--o{ subscriptions : "billed as"
  profiles ||--o{ subscriptions : holds
  profiles ||--o| wallets : "membership ledger"
  wallets ||--o{ transactions : records
  profiles ||--o{ entitlements : granted
  content ||--o{ donation_referrals : "donate via [non-custody]"
  action_circles ||--o{ donation_referrals : "fund via [non-custody]"
  stakeholders ||--o{ donation_referrals : "NGO receives [E1]"
  webhook_events ||--o| transactions : "idempotency"
  sevashop_listings ||--o{ sevashop_orders : "ordered [fwd]"
  solution_details ||--o{ solution_template_royalties : "royalties [fwd, anti-MLM]"
  patrons ||--o{ patron_subscriptions : "[fwd]"
  transactions {
    uuid id PK
    uuid profile_id FK
    text kind "membership|subscription|sponsorship|refund"
    text status
    text external_ref "Razorpay"
    int amount_paise
  }
  donation_referrals {
    uuid id PK
    uuid ngo_id FK
    int amount_paise "nullable (reported)"
    text status "initiated|confirmed|failed|unknown"
    text reported_by
  }
```

## 19–20. Media / voice & awards

```mermaid
erDiagram
  profiles ||--o{ conversations : "voice intake [fwd]"
  conversations ||--o{ utterances : "[fwd]"
  utterances ||--o{ intents : "classified [fwd]"
  intents ||--o| ai_suggestions : "drafts"
  editorial_inbox }o--|| ai_suggestions : "reviews"
  editorial_inbox ||--o{ editorial_drafts : "[fwd]"
  editorial_drafts ||--o{ charter_classifier_blocks : "[fwd]"
  editorial_drafts ||--o{ social_publishes : "[fwd]"
  charter_versions ||--o{ charter_versions : "amends [fwd]"
  awards ||--o{ awards_nominations : "[fwd]"
  awards_nominations ||--o{ awards_peer_reviews : "[fwd]"
  awards ||--o{ micro_grants : "[fwd]"
  compass_corpus_items ||--o{ compass_outputs : "cited in [fwd]"
```

## 21–22. AI, observability & config

```mermaid
erDiagram
  ai_suggestions ||--o| editorial_inbox : "assigned"
  ai_suggestions }o--o| content : "source/target (polymorphic)"
  ai_interactions }o--o| content : "source (polymorphic)"
  embeddings }o--o| content : "subject (polymorphic)"
  embeddings }o--o| tags : "subject"
  embeddings }o--o| profiles : "subject"
  audit_log }o--o| content : "entity (polymorphic, append-only)"
  ai_suggestions {
    uuid id PK
    text surface
    text kind "lookup: ai_suggestion_kinds"
    jsonb payload_jsonb
    text status "pending|accepted|rejected|expired"
    uuid decided_by FK
  }
  embeddings {
    uuid id PK
    text subject_type "content|tag|profile|action_circle"
    uuid subject_id
    text model
    int dim
    vector vector
    text content_hash
  }
  system_config {
    text key PK
    jsonb value
    text scope
  }
```

---

## How this maps to the four engines

- **Matching Engine** reads `user_follows` + `user_interests` +
  `profiles.personas[]` + `localities.path` (layer roll-up) + `embeddings`
  (semantic) → ranked feed.
- **Trust Engine** reads `endorsements.weight` (with `formula_version`) +
  `reactions` + recency → `content`/`action_circles` priority, cached on
  `user_trust_metrics` and a denormalised `priority_score`.
- **CTA Engine** reads `(viewer.personas, authority_credentials, entity,
stage)` against the code registry + `cta_overrides`.
- **Endorsement Engine** writes `endorsements` (weight from
  `authority_credentials` × `domain_match`), append-only revocation, audit
  to `audit_log`.
