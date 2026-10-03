# Audit & Analytics

## Purpose

Two non-overlapping logs. **`audit_log`** captures trust-relevant state changes in the DB. **PostHog** captures user-facing UI events, page views, conversions, feature-flag exposures. No double-logging.

## Owns

- `audit_log` (entity_type, entity_id, action, actor_id, created_at, payload_jsonb) — partitioned monthly
- `ai_interactions` (every LLM call)
- PostHog wrapper in `packages/analytics` (`useTrack()` client, `track()` server, `PostHogProvider`)

## Tables (v2 cluster 21)

See [db-v2/tables.md](../db-v2/tables.md). 5 create-now tables.

## Contract

- **`audit_log` only**: AI accept/reject, problem stage transitions, stakeholder commitments, donation referrals, role changes, badge grants/revokes, endorsement grants/revokes.
- **PostHog only**: page views, scroll, mouse, generic clicks, CTA exposures, feature-flag evaluations.
- **Both**: never. If it's user-facing AND trust-relevant, log to `audit_log` first; PostHog tracks the UI exposure separately.
- All PostHog capture goes through `packages/analytics`. **No raw `posthog.capture()` in components.**
- Event naming: lowercase snake `<noun>_<verb>` — `problem_viewed`, `mission_joined`, `endorsement_granted`.
- Required props on every event: `locale`, `entity_type`, `entity_id`, `stage`, `viewer_personas[]`.
- Sampling: dev 0%; prod session-recording 10%.

## Used by

- Every server action / API route that mutates trust-relevant state writes to `audit_log`
- Every page + interactive component emits PostHog events via the wrapper
- [governance/super-admin.md](../governance/super-admin.md) for `audit_log` browsing UI
- Investor diary feeds (`audit_log` summaries)

## Retention

- `audit_log`: partition by month; archive partitions > 12 months to cold storage.
- `ai_interactions`: 90 days online, archive thereafter.
- PostHog: per PostHog plan retention.

## Open questions

- None blocking.
