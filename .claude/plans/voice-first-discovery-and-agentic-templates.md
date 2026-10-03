# Plan — Voice-first discovery + agentic Solution Templates

> Rethink of "SevaPremi Problem Discovery System" after Phase 0. Builds on
> [docs/approach.md](../../docs/approach.md),
> [docs/architecture.md](../../docs/architecture.md), and
> [docs/data-model.md](../../docs/data-model.md) v0.1 — does not replace them.
>
> Version 0.1 · 2026-04-24 · Author: Ajay + Claude

---

## 0. TL;DR

The original discovery doc is a good **taxonomy** (hierarchy + tags + graph +
locations). But taxonomies don't onboard farmers in Patdi or grandmothers
in Bir. The thing we actually need to build is a **single conversational
surface** where every user action — search, report, comment, join a circle,
spin up a new one, pick a Solution Template — starts as one utterance
(voice or text) and ends as one accepted suggestion.

Everything downstream (categories, tags, graph edges, embeddings, circles,
template runs) is **machinery in service of that one conversation box**,
not something the user fills in.

This plan defines:

1. The **four primitives** (Utterance → Intent → Suggestion → Commitment)
   that make every user flow uniform.
2. The **intent taxonomy** — the seven user goals this box serves.
3. The **schema delta** over `data-model.md` v0.1 (what to add, what to
   change, what to leave alone).
4. The **DAG-based executor** for Solution Templates — multi-step parallel
   agent runs that respect the "AI never silently writes" rule.
5. A **13-PR phased rollout** that keeps the one-table-per-PR rule.

---

## 1. Why rethink the original doc

The original "Problem Discovery System" markdown is a strong **classification
model**: hybrid hierarchy + tags + graph + location. It answers _"how do we
store and relate problems?"_.

But it does not answer the harder questions:

- How does a 55-year-old fisherman in Guwahati **report** a problem without
  touching a form?
- When he says _"naalaa band hai"_ ("the drain is blocked"), how does the
  system **route** that utterance to the right downstream action
  (search vs report vs comment vs join)?
- Once he's reported it, how does another user **find** and **adopt** it by
  saying _"I want to help with blocked drains near Beltola"_ — in Assamese?
- When a Change Leader says _"I want to run the plastic-collection
  template for Dharamshala"_, how do we **instantiate** the template as a
  running, multi-step, parallel agent process whose every output still goes
  through human accept?

The answers live in a layer above the taxonomy — a **capture + intent +
agentic execution** layer — that the original doc doesn't describe. The
taxonomy is fine. We just need to build the layer that makes it feel like
talking to a person instead of filling a form.

---

## 2. The four primitives

One mental model, four tables, covers every voice/text interaction on the
platform:

```
  ┌──────────────┐   ┌──────────┐   ┌─────────────────┐   ┌─────────────┐
  │  Utterance   │──▶│  Intent  │──▶│  Suggestion(s)  │──▶│ Commitment  │
  │ raw, ASR'd   │   │ resolved │   │ structured draft │   │ real domain │
  │ locale-aware │   │ slots    │   │ human confirms   │   │    row(s)   │
  └──────────────┘   └──────────┘   └─────────────────┘   └─────────────┘
       (data)           (AI)             (ai_suggestions)       (tables)
```

### 2.1 Utterance

One turn of speech or text. Captured verbatim, transcribed if voice,
locale-tagged. Never thrown away — this is the training / audit corpus.

### 2.2 Intent

The _resolved_ goal: one of seven values (§3) + extracted slots (location,
category hint, problem reference, template slug, etc.). Produced by a
Haiku 4.5 classifier with a strict Zod schema.

### 2.3 Suggestion

A structured draft sitting in `ai_suggestions` — a proposed problem row,
a proposed circle, a proposed comment, a proposed template run. Never in
a domain table yet. Shown to the user as _"Here's what I understood.
Confirm, edit, or cancel."_

### 2.4 Commitment

A domain-table row (or rows) created by a stored procedure that requires
`auth.uid()`. Promotion is the _only_ path from suggestion to reality.
Enforced at the DB by RLS, tested with `pgtap` negative tests.

**Why this shape matters**: it lets us ship a single `/api/ai/capture`
endpoint that every flow reuses, and keeps the safety rail from
CLAUDE.md rule 3 intact for every feature we ever add.

---

## 3. Intent taxonomy (v1 — seven intents)

Every utterance resolves to exactly one of these, or `UNKNOWN` (which
triggers a clarifying follow-up).

| Intent               | Example utterance (hi/en)                       | Primary table(s) touched            |
| -------------------- | ----------------------------------------------- | ----------------------------------- |
| `SEARCH_PROBLEM`     | _"plastic problem near Bir"_                    | `problems` (read)                   |
| `REPORT_PROBLEM`     | _"hamaare mohalle mein kachra jal raha hai"_    | `problems` (draft)                  |
| `COMMENT_ON_PROBLEM` | _"I can donate masks for this"_                 | `comments` (draft)                  |
| `JOIN_CIRCLE`        | _"main iss circle mein help karna chahta hoon"_ | `circle_members` (draft)            |
| `CREATE_CIRCLE`      | _"start a circle for Patdi water harvesting"_   | `missions`+`action_circles` (draft) |
| `DISCOVER_TEMPLATE`  | _"what has worked for school dropout?"_         | `solution_templates` (read)         |
| `RUN_TEMPLATE`       | _"run the plastic-collection template here"_    | `solution_runs` (draft)             |

Out of scope for v1 (capture in `intents` as `UNKNOWN` + a flag — ship
later): scheme lookup, donation-referral intent, profile edits, moderation
reports, Saathi-specific commands.

### Classification contract

- **Model**: Claude Haiku 4.5, prompt-cached.
- **Output schema** (Zod, in `packages/validators/intents.ts`):
  ```ts
  { intent: IntentEnum, confidence: number, slots: SlotBag, clarifier: string | null }
  ```
- **Confidence gate**: if `confidence < 0.65`, treat as `UNKNOWN` and use
  `clarifier` to ask one follow-up.
- **Slot bag**: location_hint, category_hint, subject_ref (problem/circle/
  template id or slug), tags, severity, free_text. Every slot optional.

---

## 4. UX contract — one conversation box

This is the single UI asset the whole platform funnels through. Everything
else (directory pages, circle pages, template pages) is _display_, not
_input_.

### 4.1 Placement

- Persistent, across every page (top bar on desktop, bottom sheet on
  mobile — both locale-aware).
- Keyboard shortcut `/` focuses it.
- Mic icon on the right → Bhashini ASR (with Whisper fallback per
  architecture.md §7).

### 4.2 Interaction loop

1. User types or speaks.
2. Spinner: _"samajh raha hoon…"_ ("understanding…").
3. Response card shows:
   - **Detected intent** (editable dropdown — user can override).
   - **Structured draft** (title, location, category guess, tags).
   - Up to **3 related items** (for search/report: "Is it one of these?";
     for join/template: "Did you mean?").
   - **Primary button**: _Confirm_ (or _Submit_, or _Join_).
   - **Secondary**: _Edit_, _Cancel_.
4. If a required slot is missing, **one** follow-up question in the same
   card (never a multi-field form). Example: _"Which locality did you
   mean — Bir (HP) or Bir (Punjab)?"_.
5. On confirm → server action promotes the suggestion → redirect to the
   commitment's canonical page.

### 4.3 What we deliberately do NOT build

- Multi-step wizards.
- Modal forms for problem entry.
- Separate "report" / "search" / "comment" pages with their own inputs.
  The directory pages stay read-only; the box on them does everything.

---

## 5. Schema delta over `data-model.md` v0.1

Additions and changes only. Anything not listed here is unchanged.

### 5.1 NEW — AI capture layer

#### `conversations`

One per user session of the conversation box. Lets us group turns across
clarifiers.

```
id, profile_id, opened_at, last_turn_at, closed_at nullable,
locale, entry_surface enum('top_bar','mobile_sheet','page_embed','voice_only'),
summary_md nullable (filled async on close).
```

#### `utterances`

Raw and transcribed turns. Voice and text both land here.

```
id, conversation_id, turn_ordinal int, actor_kind enum('user','agent'),
modality enum('text','voice'), audio_storage_key nullable,
locale_detected, raw_text, transcript_text nullable,
asr_provider enum('bhashini','whisper') nullable, asr_confidence numeric nullable,
created_at.
```

#### `intents`

One row per classified user utterance (agent utterances don't produce
intents). Links to the suggestion it produced, if any.

```
id, utterance_id unique, conversation_id,
intent enum(SEARCH_PROBLEM | REPORT_PROBLEM | COMMENT_ON_PROBLEM | JOIN_CIRCLE
           | CREATE_CIRCLE | DISCOVER_TEMPLATE | RUN_TEMPLATE | UNKNOWN),
confidence numeric, slots jsonb, clarifier_text nullable,
model text, prompt_version text, latency_ms int, cost_usd numeric.
```

#### `ai_suggestions` (extend existing)

Add `intent_id uuid nullable` and `conversation_id uuid nullable`. Both
indexed. Enables per-conversation audit and per-intent accept-rate
dashboards.

### 5.2 NEW — Semantic + graph layer

#### `embeddings` (polymorphic)

Single table, pgvector.

```
id, subject_type enum('problem','circle','template','comment','utterance'),
subject_id, model text, dim int, vector vector(768),
content_hash text (for dedup), created_at.
unique(subject_type, subject_id, model).
```

Index: `ivfflat (vector vector_cosine_ops) with (lists = 100)` — tune
when row count > 100k.

`model` + `dim` columns are load-bearing: they let us swap embedding
models later without losing data. A background job re-embeds into a
second row per subject under the new model; once coverage hits 100%,
we flip the read path to the new `model` via a single config change,
then drop the old rows. No downtime.

#### `problem_relations` (NEW — was implied in the old doc, missing from v0.1)

Typed graph edges between problems.

```
id, src_problem_id, dst_problem_id, kind enum('related_to','causes',
'caused_by','duplicate_of','parent_of','child_of'),
created_by, evidence_md nullable, strength numeric default 1.0,
unique(src_problem_id, dst_problem_id, kind).
```

Every edge is bidirectional semantically; we store one directed row and
a view emits the inverse. `duplicate_of` is the only one that auto-hides
the duplicate from default feeds.

### 5.3 NEW — Engagement

#### `comments` (NEW — missing from v0.1 entirely)

Polymorphic, threaded.

```
id, subject_type enum('problem','circle','mission','solution_run'),
subject_id, parent_comment_id nullable, author_profile_id,
body_md, body_i18n_ref nullable (sidecar pointer),
status enum('visible','hidden_by_author','removed_by_moderator'),
created_at, edited_at nullable.
```

RLS: public read where subject is public; write requires auth; edit/delete
by author only (with a 30-min edit window, then immutable — audit-friendly).

Sidecar `comments_i18n` per `*_i18n` convention.

#### `action_circle_problems` (NEW)

M:N between circles and problems. Currently a circle inherits its
problem only via its mission; voice-first flows often attach multiple
problems to one circle.

```
circle_id, problem_id, role enum('primary','secondary'), added_by, added_at,
primary key(circle_id, problem_id).
```

### 5.4 NEW — Agentic Solution Template executor

This is where the bulk of new work lives. Current `solution_template_steps`
is ordered (`ordinal int`). That's fine for a printable checklist, but
not for **parallel** execution. We introduce a DAG.

#### `solution_template_step_types` (lookup)

Enumerates what kinds of steps an agent can run.

```
slug primary key, label, description,
executor enum('agent','human','hybrid'),
parallelisable bool default true.
```

Seed values for v1:

- `research` — agent gathers context, links schemes/NGOs/census data.
- `draft_milestones` — agent proposes a milestone plan.
- `draft_tasks` — agent breaks milestones into tasks.
- `draft_outreach` — agent drafts messages to stakeholders (not sent).
- `schedule` — agent proposes a timeline.
- `crowdfund_setup` — agent drafts donation-referral copy (no write).
- `document` — agent drafts the public mission page.
- `human_approve` — explicit checkpoint; no agent work.
- `human_execute` — a real-world task (attend meeting, pick up waste).

#### `solution_template_steps` (REPLACE the current ordered model)

```
id, template_id, slug unique per template, step_type_slug,
title, body_md, inputs_schema jsonb (Zod), outputs_schema jsonb (Zod),
roles_required jsonb, est_minutes int nullable, is_optional bool default false.
```

Drop `ordinal`. Order now comes from edges.

#### `solution_template_edges` (NEW)

```
template_id, from_step_id, to_step_id, kind enum('sequential','fanout','checkpoint'),
primary key(template_id, from_step_id, to_step_id).
```

Constraint: edge graph must be acyclic. Enforced at write time by a
check-function (Postgres recursive CTE) — added as a migration-level test.

#### `solution_runs` (NEW)

An instance of a template attached to a circle (and usually a mission).

```
id, template_id, template_version int, circle_id, mission_id nullable,
started_by_profile_id, started_at, closed_at nullable,
status enum('draft','running','awaiting_human','completed','abandoned'),
inputs jsonb (frozen slots at start), summary_md nullable.
```

#### `solution_run_steps` (NEW)

Per-step execution state. One row per template step per run.

```
id, run_id, template_step_id, status enum('pending','ready','running',
'awaiting_accept','accepted','rejected','skipped','failed'),
started_at nullable, finished_at nullable,
agent_output_suggestion_id nullable (→ ai_suggestions.id when agent writes),
human_accepted_by nullable, human_accepted_at nullable,
rejection_reason nullable, retries int default 0.
```

Invariant: no `solution_run_step` transitions to `accepted` without a
non-null `human_accepted_by`. Enforced by a trigger + a negative `pgtap`
test.

#### `solution_run_step_assignments` (NEW)

Who (human or agent) owns which step of a running template.

```
run_step_id, assignee_kind enum('agent','profile','role'),
assignee_ref text (profile_id | role slug | agent slug),
assigned_by, assigned_at.
```

### 5.5 Changes to existing tables

- `activity_events` — add `verb` values: `utterance_received`,
  `intent_resolved`, `suggestion_accepted`, `run_step_completed`.
- `ai_interactions` — add `conversation_id`, `intent_id`, `run_step_id` as
  nullable FKs; helps every dashboard join cleanly.
- `ai_suggestions` — extend with `intent_id`, `conversation_id`,
  `run_step_id` (all nullable) so each suggestion knows its origin.

### 5.7 Embedding service (new hosting surface)

A fourth runtime joins the stack, alongside Vercel (web), Supabase (data),
and Claude API (reasoning): a self-hosted embedding service.

```
Next.js server action
   │  POST /embed { text, kind }    (X-SevaPremi-Key: ...)
   ▼
Railway (always-on tier, ~$5/mo)
   │  FastAPI + sentence-transformers
   │  multilingual-E5-base, 768 dim, CPU
   ▼
vector: number[768]
   │
   ▼
Supabase Postgres — pgvector column on `embeddings`
```

#### Repo + deploy

- New repo `sevapremi-embeddings` (separate from the monorepo — language
  boundary; avoids pulling Python into pnpm/Turbo).
- Railway service, **always-on tier** (no sleep — cold starts would
  break the live `REPORT_PROBLEM` flow).
- Secret: `EMBED_API_KEY` in both Railway env and Vercel env.

#### API contract (lives in `packages/validators/embedding.ts` for the client)

```
POST /embed
  Headers: X-SevaPremi-Key: <secret>
  Body:    { text: string, kind: "query" | "passage" }
  200:     { model: "multilingual-e5-base", dim: 768, vector: number[768] }

POST /embed/batch
  Headers: X-SevaPremi-Key: <secret>
  Body:    { items: [{ id: string, text: string, kind: "query"|"passage" }]
             (1..32) }
  200:     { model, dim, results: [{ id, vector: number[768] }] }
```

#### E5 input convention (critical, easy to forget)

E5 expects a prefix on every input:

- Live user query (search, dedup check) → `"query: " + text`
- Stored document (problem title+body, comment, etc.) → `"passage: " + text`

The `/embed` endpoint accepts a `kind` field and applies the prefix
server-side so the client never has to remember. Any call site that
constructs the prefix itself is a bug.

#### Rate limiting + observability

- Upstash-based rate limit on the Next.js side before hitting Railway
  (60 req/min per user, 10 req/sec per IP anonymous).
- Sentry on the FastAPI app; Prometheus-style `/metrics` later.

#### When to revisit

- If pilot ASR latency via Bhashini crosses 2s P95 — consider
  co-locating AI4Bharat **IndicConformer** (ASR) on the same Railway
  service. Same infra, incremental migration.
- If embedding throughput exceeds 20 req/sec sustained — move to a
  GPU tier or to Modal / Replicate.
- If retrieval quality underperforms in a specific language — re-run
  the §9.1 eval and swap model via the `model` column path above.

### 5.8 Things we deliberately do NOT add

- Synonym tables — `pg_trgm` + Bhashini + embeddings handle this.
- A bespoke full-text layer — Postgres FTS + pgvector is enough until
  10M+ rows.
- A separate graph DB — Postgres with `problem_relations` + recursive
  CTEs is fine to 1M edges; revisit when a query crosses 300ms P95.

---

## 6. The agentic Solution Template executor

This is the subsystem that makes a template feel alive. Given a `solution_run`,
it walks the DAG, runs agent steps in parallel where the graph allows, and
stops at every human-accept checkpoint.

### 6.1 Lifecycle

```
  ┌────────────┐
  │  created   │  solution_run inserted (status='draft')
  └─────┬──────┘
        │ human clicks "Start run"
        ▼
  ┌────────────┐
  │  running   │  executor picks all steps with no unmet deps
  └─────┬──────┘
        │ runs each in its own Supabase Edge Function invocation
        ▼
  ┌──────────────────┐
  │ awaiting_accept  │  agent steps finished — suggestions staged
  └─────┬────────────┘
        │ humans accept/reject each step in circle UI
        ▼
  ┌──────────────────┐
  │ running (round n)│  next wave of steps becomes "ready"
  └─────┬────────────┘
        │ … repeat until terminal ...
        ▼
  ┌────────────┐
  │ completed  │  or  │ abandoned │
  └────────────┘      └───────────┘
```

### 6.2 Execution rules

- **Parallelism**: steps with all predecessors `accepted` run concurrently,
  subject to `step_type.parallelisable`. Max fanout per run = 5 (config).
- **Idempotency**: every step has a deterministic `input_hash`. Re-running
  a step returns the cached `ai_suggestions` row if inputs haven't changed.
- **Cost ceiling**: a run has an optional `max_cost_usd`; the executor
  pauses and asks for human confirmation when 80% consumed.
- **Timeouts**: each step has an `est_minutes` and a 3× hard cap.
- **No domain writes**: every agent step writes only to `ai_suggestions`
  (with `run_step_id` FK). Promotion happens only on human accept, via
  the same stored procedure every other suggestion uses.

### 6.3 Where the executor runs

- **Orchestrator**: a Supabase Edge Function `solution-run-tick`, called
  by `pg_cron` every 30s for `status in ('running','awaiting_accept')`.
- **Per-step execution**: separate Edge Function invocations so a stuck
  step doesn't block the tick.
- Later (post-PR13), migrate to Inngest when we want durable retries and
  fanout > 5. Per architecture.md §3, we add Inngest only when workflows
  justify it.

### 6.4 What an agent step looks like in code

All step executors live in `packages/ai/steps/<slug>.ts` and export:

```ts
export const research: StepExecutor = {
  slug: 'research',
  inputSchema: z.object({
    problem_id: z.string().uuid(),
    locality_id: z.string().uuid().nullable(),
  }),
  outputSchema: z.object({
    findings_md: z.string(),
    linked_scheme_ids: z.array(z.string().uuid()),
  }),
  model: 'claude-haiku-4-5-20251001',
  promptVersion: '2026-04-research-v1',
  run: async (ctx, input) => {
    /* ... */
  },
};
```

The executor uses the schemas to validate in and out; bad output → step
goes to `failed`, not `accepted`. This is how we keep the typed-end-to-end
rule from CLAUDE.md.

---

## 7. Safety rails (re-affirming CLAUDE.md rules)

Every rule in CLAUDE.md maps to a specific mechanism in this plan:

| Rule                        | How this plan honours it                                                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| RLS-first                   | Every new table ships with policy + negative `pgtap` test in the same PR. §8 sequences them.                                                  |
| Typed end-to-end            | Zod schemas in `packages/validators` for intents, slots, every step's I/O.                                                                    |
| AI never silently writes    | `ai_suggestions` is the _only_ write target for any agent path; `solution_run_steps.accepted` requires a non-null human acceptor.             |
| SEO first-class             | Public problem / circle / template pages stay RSC-rendered. The conversation box never touches SEO — it's a client shell over server actions. |
| Lighthouse budget           | Mic + MapLibre + embeddings client are dynamic imports only.                                                                                  |
| Non-custody                 | Nothing in this plan moves money. `crowdfund_setup` step drafts copy, no writes to `donation_referrals`.                                      |
| One table + RLS + UI per PR | Literal rollout in §8.                                                                                                                        |

---

## 8. Phased rollout — 13 PRs, one concern each

Each PR ships: migration + RLS + at least one negative test + a thin UI
or server-action demo. Title convention per CLAUDE.md: `[P1/...]`.

### Phase A — Capture (3 PRs)

- **PR1** `[P1/ai] conversations table + RLS`. Introduces the session
  container. Server action `openConversation`. One `pgtap` test: a user
  cannot read another user's conversation.
- **PR2** `[P1/ai] utterances + Bhashini ASR client`. Adds
  `packages/ai/asr.ts` with Bhashini client (Whisper fallback flag).
  Server action `appendUtterance`.
- **PR3** `[P1/ai] intents + classifier`. Adds `packages/ai/intent.ts`
  (Haiku 4.5, prompt-cached). Server action `classifyUtterance`. Seven
  intents in enum, all routed to `UNKNOWN` handler for now.

### Phase B — Problem flow end-to-end (3 PRs)

- **PR4** `[P1/discovery] embeddings table + pgvector`. Migration enables
  `vector` extension, indexes for problem subjects only at first.
- **PR5** `[P1/discovery] problem_relations graph edges`. `duplicate_of`
  hides from default feed. Dedup suggestion uses embedding + FTS rerank.
- **PR6** `[P1/discovery] wire conversation box → REPORT_PROBLEM flow`.
  First end-to-end: voice → utterance → intent → suggestion → accept →
  `problems` row. This is the demo.

### Phase C — Comments + Search + Saathi-style matching (2 PRs)

- **PR7** `[P1/comments] comments polymorphic + RLS + thread UI`. Wires
  `COMMENT_ON_PROBLEM` intent. 30-min edit window invariant tested.
- **PR8** `[P1/search] SEARCH_PROBLEM flow`. Embedding search + FTS +
  locality filter. No new table; uses what PR4 added.

### Phase D — Circles via voice (2 PRs)

- **PR9** `[P1/circles] action_circle_problems M:N + intent routes`.
  Enables `JOIN_CIRCLE` and `CREATE_CIRCLE` paths.
- **PR10** `[P1/circles] matchmaker agent`. Given a problem or an utterance,
  suggest up to 3 existing circles before offering a new one.

### Phase E — Agentic templates (3 PRs)

- **PR11** `[P2/templates] step types + DAG edges`. Schema migration,
  seed the 9 step types, add cycle-check function + test.
- **PR12** `[P2/templates] solution_runs + run_steps + run_step_assignments`.
  Schema + minimal UI (list of steps with statuses).
- **PR13** `[P2/templates] executor + DISCOVER/RUN_TEMPLATE intents`.
  Edge function tick loop, cost ceiling, per-step idempotency. Ship
  with one real template: _plastic-collection-drive_.

### What's out of scope for this plan

- Template versioning UI (phase 5 on the existing roadmap — intersects
  cleanly but not needed for voice+agentic foundation).
- Inngest migration (defer until fanout > 5 is a real need).
- Moderation agent (separate plan — shares `ai_suggestions` infra).
- Non-Latin script search quality tuning (separate plan once pilot data
  arrives).

---

## 9. Decisions needed before PR1

1. **Embedding model + dimension** — **multilingual-E5-base** (768 dim),
   self-hosted on Railway (FastAPI + `sentence-transformers`), behind an
   API-key-authenticated `/embed` and `/embed/batch` endpoint. Chosen over
   hosted APIs (Voyage, Cohere) for: predictable cost, data sovereignty
   (DPDP-aligned), and civic-tech brand alignment with open-weights
   models. See §5.7 for service design.

   **Pre-lock eval** (2 days, before PR4): score E5-base vs MuRIL vs
   AI4Bharat IndicSBERT on retrieval@10 across 100 representative
   SevaPremi-style utterances in Hindi, Tamil, Assamese, Gujarati, and
   Hinglish. Lock the winner. Model is swappable post-lock because
   every `embeddings` row carries `model` + `dim`.

2. **Bhashini vs Whisper default** — default Bhashini, fallback Whisper
   on `asr_confidence < 0.7` or timeout > 3s. Matches architecture.md §3.
3. **Who can open a conversation while unauthenticated?** Proposal:
   anonymous conversations allowed but capped at 3 utterances; must sign
   up to convert any suggestion to a commitment.
4. **Comment edit window** — 30 min proposed. Confirm with moderation policy.
5. **Run cost ceiling default** — $1.00 proposed. Overridable per template.
6. **Locale of record for utterances** — store both original locale AND an
   English gloss, so the agent always has a canonical input (consistent
   with `*_i18n` design in approach.md §11).

---

## 10. Metrics that tell us it's working

Per-intent dashboards in PostHog, rolled up weekly:

- **Activation**: % of new users whose first action is a conversation-box
  utterance (target: > 70% by Phase 1 end).
- **Suggestion accept rate**, per intent (target: > 55% for REPORT,
  > 75% for SEARCH).
- **Utterance → commitment latency** (P50, P95) — target P50 < 15s for
  text, < 30s for voice.
- **Clarifier rate** — % of utterances needing a follow-up (target:
  < 25%). Higher = classifier tuning needed.
- **Template run completion rate** (% of `solution_runs` reaching
  `completed`) — target > 40% in pilots.
- **Agent cost per commitment** — target < $0.05 for non-template
  intents, < $0.80 per completed template run.
- **Voice share** — % of utterances via mic per locale; sanity-checks
  that rural pilots are actually using voice.

---

## 11. Open questions for you to decide

1. Do we want the conversation box to also handle profile edits and
   donation-referral intents in Phase 1, or strictly the seven listed?
   Recommendation: ship the seven, add the rest in Phase 4/5.
2. Should `solution_runs` be attachable to a problem _without_ a circle
   (e.g., pre-circle exploration)? Recommendation: no — enforce
   `circle_id not null`, because the human-accept step needs an owner.
3. Saathi copilot (approach.md §10) — does it share this executor or
   run its own? Recommendation: share. Same DAG model, different
   templates.
4. Default language for the agent's internal reasoning prompts — English
   (easier to debug) or the user's locale (faster, one less hop)?
   Recommendation: English for reasoning, output back in the user's
   locale via Bhashini translate. Keeps prompt caching hit-rate high.
5. Name the conversation box — `Puchho` ("ask"), `Bolo` ("speak"),
   `SevaBox`? Needs brand input before PR1.

---

## 12. Glossary (for this plan)

- **Utterance** — one user turn of voice or text.
- **Intent** — one of the seven goals above, with slots.
- **Suggestion** — a draft row in `ai_suggestions` awaiting human accept.
- **Commitment** — a real domain-table row, created by a human accepting
  a suggestion.
- **Run** — an instance of a Solution Template executing as a DAG of
  agent + human steps.
- **Step** — one node of the DAG; has a type, inputs, outputs, and
  parallelism rules.

---

## 13. Next actions

1. You review this plan end-to-end and answer the §11 questions.
2. We lock §9 decisions (embedding model, ASR policy, cost ceiling,
   naming) — one short session.
3. I open PR1 (`conversations` table + RLS + negative test) and we ship
   one PR a day from there.
4. Demo target: the `REPORT_PROBLEM` flow voice-end-to-end (PR1–PR6)
   as the Phase 1 investor artefact.
