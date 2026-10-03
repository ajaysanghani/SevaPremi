import { pgTable, uuid, text, integer, numeric, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { profiles } from './identity';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// audit_log — trust-relevant state changes only.
// NOT for: page views, clicks, generic UI events (PostHog handles those).
// Indexed on (entity_type, entity_id, created_at).
// Future: partition by month when row count warrants it.
// ---------------------------------------------------------------------------
export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  entityType: text('entity_type').notNull(),
  entityId: uuid('entity_id'),
  event: text('event').notNull(),
  actorId: uuid('actor_id').references(() => profiles.id),
  payloadJsonb: jsonb('payload_jsonb').default({}).notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;

// ---------------------------------------------------------------------------
// ai_interactions — every LLM call, one row per invocation.
// Do NOT double-log to audit_log.
// ---------------------------------------------------------------------------
export const aiInteractions = pgTable('ai_interactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  surface: text('surface').notNull(),
  model: text('model').notNull(),
  inputTokens: integer('input_tokens').default(0).notNull(),
  outputTokens: integer('output_tokens').default(0).notNull(),
  costUsd: numeric('cost_usd', { precision: 10, scale: 6 }).default('0').notNull(),
  latencyMs: integer('latency_ms').default(0).notNull(),
  sourceEntityType: text('source_entity_type'),
  sourceEntityId: uuid('source_entity_id'),
  actorId: uuid('actor_id').references(() => profiles.id),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type AiInteraction = typeof aiInteractions.$inferSelect;
export type NewAiInteraction = typeof aiInteractions.$inferInsert;
