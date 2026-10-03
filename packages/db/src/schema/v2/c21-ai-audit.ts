/**
 * v2 Schema · Cluster 21 · AI, Editorial & Audit
 * Tables: ai_suggestion_kinds, ai_suggestions, editorial_inbox,
 *         ai_interactions (partitioned parent), embeddings, audit_log (partitioned parent)
 *
 * ai_interactions and audit_log are PARTITION BY RANGE (created_at).
 * Drizzle declares the parent table only; SQL creates monthly child partitions.
 */
import { pgTable, uuid, text, timestamp, integer, numeric, index } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// ai_suggestion_kinds — lookup / config table for AI suggestion types
// ---------------------------------------------------------------------------
export const aiSuggestionKinds = pgTable('ai_suggestion_kinds', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  label: text('label').notNull(),
  description: text('description'),
  isActive: text('is_active').notNull().default('true'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type AiSuggestionKind = typeof aiSuggestionKinds.$inferSelect;
export type NewAiSuggestionKind = typeof aiSuggestionKinds.$inferInsert;

// ---------------------------------------------------------------------------
// ai_suggestions — all AI-generated proposals awaiting human review (HR3)
// ---------------------------------------------------------------------------
export const aiSuggestions = pgTable(
  'ai_suggestions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id'),
    proposedData: text('proposed_data').notNull(),
    confidence: numeric('confidence', { precision: 5, scale: 4 }),
    reviewedBy: uuid('reviewed_by'),
    reviewedAt: tstz('reviewed_at'),
    status: text('status').notNull().default('pending'),
    rejectionReason: text('rejection_reason'),
    modelId: text('model_id'),
    promptVersion: text('prompt_version'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEntity: index('ai_suggestions_entity_idx').on(t.entityType, t.entityId),
    idxStatus: index('ai_suggestions_status_idx').on(t.status),
    idxKind: index('ai_suggestions_kind_idx').on(t.kind),
  }),
);

export type AiSuggestion = typeof aiSuggestions.$inferSelect;
export type NewAiSuggestion = typeof aiSuggestions.$inferInsert;

// ---------------------------------------------------------------------------
// editorial_inbox — curated queue for human editorial review
// ---------------------------------------------------------------------------
export const editorialInbox = pgTable(
  'editorial_inbox',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    itemType: text('item_type').notNull(),
    itemId: uuid('item_id').notNull(),
    reason: text('reason').notNull(),
    priority: integer('priority').notNull().default(50),
    assignedTo: uuid('assigned_to'),
    status: text('status').notNull().default('queued'),
    resolvedBy: uuid('resolved_by'),
    resolvedAt: tstz('resolved_at'),
    resolution: text('resolution'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxItem: index('editorial_inbox_item_idx').on(t.itemType, t.itemId),
    idxStatus: index('editorial_inbox_status_idx').on(t.status),
    idxPriority: index('editorial_inbox_priority_idx').on(t.priority),
  }),
);

export type EditorialInboxItem = typeof editorialInbox.$inferSelect;
export type NewEditorialInboxItem = typeof editorialInbox.$inferInsert;

// ---------------------------------------------------------------------------
// ai_interactions — every LLM call log (PARTITION BY RANGE parent only)
// ---------------------------------------------------------------------------
export const aiInteractions = pgTable(
  'ai_interactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id'),
    profileId: uuid('profile_id'),
    modelId: text('model_id').notNull(),
    promptVersion: text('prompt_version'),
    inputTokens: integer('input_tokens'),
    outputTokens: integer('output_tokens'),
    totalTokens: integer('total_tokens'),
    latencyMs: integer('latency_ms'),
    entityType: text('entity_type'),
    entityId: uuid('entity_id'),
    purposeKind: text('purpose_kind').notNull(),
    status: text('status').notNull().default('ok'),
    errorCode: text('error_code'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at. Partitioned by created_at (monthly).
  },
  (t) => ({
    idxProfile: index('ai_interactions_profile_idx').on(t.profileId),
    idxKind: index('ai_interactions_kind_idx').on(t.purposeKind),
  }),
);

export type AiInteraction = typeof aiInteractions.$inferSelect;
export type NewAiInteraction = typeof aiInteractions.$inferInsert;

// ---------------------------------------------------------------------------
// embeddings — vector embeddings for FTS / similarity search
// ---------------------------------------------------------------------------
export const embeddings = pgTable(
  'embeddings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    locale: text('locale').notNull().default('en'),
    model: text('model').notNull(),
    vectorDim: integer('vector_dim').notNull(),
    // Vector stored as text (pgvector extension; type registered in SQL)
    embedding: text('embedding').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxEntity: index('embeddings_entity_idx').on(t.entityType, t.entityId, t.locale),
  }),
);

export type Embedding = typeof embeddings.$inferSelect;
export type NewEmbedding = typeof embeddings.$inferInsert;

// ---------------------------------------------------------------------------
// audit_log — trust-relevant state changes (PARTITION BY RANGE parent only)
// ---------------------------------------------------------------------------
export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    action: text('action').notNull(),
    actorId: uuid('actor_id'),
    actorKind: text('actor_kind').notNull().default('user'),
    before: text('before'),
    after: text('after'),
    metadata: text('metadata'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at. Partitioned by created_at (monthly).
  },
  (t) => ({
    idxEntity: index('audit_log_entity_idx').on(t.entityType, t.entityId, t.createdAt),
    idxActor: index('audit_log_actor_idx').on(t.actorId),
  }),
);

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;
