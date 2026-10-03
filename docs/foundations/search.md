# Search

## Purpose

Cross-entity search that respects locality, persona, and authority filters. **Postgres FTS** for keyword + **pgvector** for semantic. No external search service until volume justifies it.

## Owns

- FTS indexes on `posts.search_tsv`, `missions.search_tsv`, `stories.search_tsv`, `organizations.search_tsv`
- `embeddings(subject_type, subject_id, vector)` — pgvector, dim 768 (E5-base) self-hosted on Railway
- `/api/search` route handler with locality + persona + entity_type filters
- `<SearchBar>` in `packages/ui` (planned)

## Tables

Indexes on existing tables in clusters 4, 7, 8. `embeddings` table in cluster 21.

## Contract

- FTS first (cheap, deterministic); embedding second (rerank top-50 from FTS by semantic similarity to the query).
- Default radius: respects viewer's `default_locality_id` + locality layer (per ADR 001).
- Filterable by `entity_type` (`problem | mission | story | organization | event | template | course | yatra | product`).
- Persona-aware: results respect viewer's persona for CTA rendering, but discovery itself is open.
- Single search bar surfaces results across all entity types (faceted by entity_type in the result UI).

## Trigger to swap backend

Per [pending-decisions.md](../pending-decisions.md): adopt **Typesense** when problems > 10k OR P95 latency > 200ms. Until then, Postgres-only.

## Used by

- Top nav search box (P2.13)
- [community/seva-categories-tags.md](../community/seva-categories-tags.md) — category/tag listing pages
- [community/problems-solutions-stories.md](../community/problems-solutions-stories.md) — duplicate detection on new problem submit

## Open questions

- Embedding host migration (self-hosted Railway → managed Voyage AI / OpenAI embeddings) — revisit at 100k embeddings.
