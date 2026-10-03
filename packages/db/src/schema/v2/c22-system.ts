/**
 * v2 Schema · Cluster 22 · System configuration
 * Tables: system_config, system_thresholds, rate_limit_policies,
 *         rate_limit_counters, stage_slas, persona_definitions
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  boolean,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// persona_definitions — config-driven persona catalog (individual + org)
// ---------------------------------------------------------------------------
export const personaDefinitions = pgTable(
  'persona_definitions',
  {
    slug: text('slug').primaryKey(),
    label: text('label').notNull(),
    description: text('description'),
    appliesTo: text('applies_to').notNull(),
    helpSlug: text('help_slug'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxAppliesTo: index('persona_definitions_applies_to_idx').on(t.appliesTo, t.sortOrder),
  }),
);

export type PersonaDefinition = typeof personaDefinitions.$inferSelect;
export type NewPersonaDefinition = typeof personaDefinitions.$inferInsert;

// ---------------------------------------------------------------------------
// system_config — key-value operational config; editable by super_admin
// ---------------------------------------------------------------------------
export const systemConfig = pgTable('system_config', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  description: text('description'),
  updatedBy: uuid('updated_by'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type SystemConfig = typeof systemConfig.$inferSelect;
export type NewSystemConfig = typeof systemConfig.$inferInsert;

// ---------------------------------------------------------------------------
// app_settings — structured (jsonb) operational settings; read by middleware
// (ADR 009 D8). Keys prefixed "public." are anon/authenticated-readable;
// all writes are super_admin only. Distinct from system_config (scalar text).
// ---------------------------------------------------------------------------
export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedBy: uuid('updated_by'),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type AppSetting = typeof appSettings.$inferSelect;
export type NewAppSetting = typeof appSettings.$inferInsert;

// ---------------------------------------------------------------------------
// system_thresholds — numeric thresholds driving engine behaviour
// ---------------------------------------------------------------------------
export const systemThresholds = pgTable('system_thresholds', {
  key: text('key').primaryKey(),
  value: numeric('value', { precision: 12, scale: 4 }).notNull(),
  unit: text('unit'),
  description: text('description'),
  updatedBy: uuid('updated_by'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type SystemThreshold = typeof systemThresholds.$inferSelect;
export type NewSystemThreshold = typeof systemThresholds.$inferInsert;

// ---------------------------------------------------------------------------
// rate_limit_policies — per-action rate limit config
// ---------------------------------------------------------------------------
export const rateLimitPolicies = pgTable(
  'rate_limit_policies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    action: text('action').unique().notNull(),
    windowSeconds: integer('window_seconds').notNull(),
    maxRequests: integer('max_requests').notNull(),
    burstMaxRequests: integer('burst_max_requests'),
    description: text('description'),
    isActive: text('is_active').notNull().default('true'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxAction: index('rate_limit_policies_action_idx').on(t.action),
  }),
);

export type RateLimitPolicy = typeof rateLimitPolicies.$inferSelect;
export type NewRateLimitPolicy = typeof rateLimitPolicies.$inferInsert;

// ---------------------------------------------------------------------------
// rate_limit_counters — sliding-window counters (append-only; TTL in app)
// ---------------------------------------------------------------------------
export const rateLimitCounters = pgTable(
  'rate_limit_counters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    action: text('action').notNull(),
    bucketKey: text('bucket_key').notNull(),
    windowStart: tstz('window_start').notNull(),
    count: integer('count').notNull().default(1),
    expiresAt: tstz('expires_at').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    idxBucket: index('rate_limit_counters_bucket_idx').on(t.action, t.bucketKey, t.windowStart),
    idxExpiry: index('rate_limit_counters_expiry_idx').on(t.expiresAt),
  }),
);

export type RateLimitCounter = typeof rateLimitCounters.$inferSelect;
export type NewRateLimitCounter = typeof rateLimitCounters.$inferInsert;

// ---------------------------------------------------------------------------
// stage_slas — configurable SLA per problem_type × stage
// ---------------------------------------------------------------------------
export const stageSlas = pgTable(
  'stage_slas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    problemType: text('problem_type').notNull(),
    stage: text('stage').notNull(),
    warnAfterHours: integer('warn_after_hours').notNull(),
    escalateAfterHours: integer('escalate_after_hours').notNull(),
    isActive: text('is_active').notNull().default('true'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxProblemStage: index('stage_slas_problem_stage_idx').on(t.problemType, t.stage),
  }),
);

export type StageSla = typeof stageSlas.$inferSelect;
export type NewStageSla = typeof stageSlas.$inferInsert;
