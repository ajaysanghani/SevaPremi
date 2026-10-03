# AI Gateway — `packages/ai`

## Purpose

Single egress for every Claude / LLM call. Direct SDK imports from `apps/web` are banned. All agentic writes route through `ai_suggestions` and require a human-accept action — agent identity has **no** INSERT/UPDATE on domain tables (hard rule 3).

## Owns

- `packages/ai` — Claude client, model selection helpers, prompt-caching wrappers
- `ai_suggestions` (queue: kind, target_entity, payload_jsonb, status, accepted_by, accepted_at)
- `ai_interactions` (audit trail of every LLM call)
- `embeddings` (subject_type, subject_id, vector) — pgvector
- `editorial_inbox` view (open `ai_suggestions` grouped by surface)

## Tables (v2 cluster 21)

Shared with audit-analytics. See [db-v2/tables.md](../db-v2/tables.md).

## Models

- **Opus 4.7** (`claude-opus-4-7`) — reasoning, planning, expert review screening
- **Haiku 4.5** (`claude-haiku-4-5-20251001`) — classification, summarisation, high-volume

## Contract

- Every LLM call logs to `ai_interactions` (model, tokens, cost, latency, prompt_hash).
- Prompt caching is on for recurring prompts (system prompts, persona definitions).
- AI moderation classifications write to `ai_suggestions`, never directly to a `flagged` column.
- AI screens new Solution Blueprints and Inspirations for spam/safety before they enter the verifier queue.
- Locality Pulse + Solver scoring + Inspiration extraction + Social drafting all live here.

## Used by

- Every server action that needs LLM
- Editorial Inbox UI (admin reviews `ai_suggestions`)
- [community/problems-solutions-stories.md](../community/problems-solutions-stories.md) (AI screening, stage classification)
- [units/sevamilan.md](../units/sevamilan.md) (event description summarisation)
- [units/SwaVikas.md](../units/SwaVikas.md) (course matching)

## Open questions

- Voice intake (Bhashini) — deferred i18n decision in [pending-decisions.md](../pending-decisions.md); revisit with i18n.
