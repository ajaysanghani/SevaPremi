/**
 * v2 Schema · Cluster 2 · Authority, roles & trust
 * Tables: authority_credentials, platform_roles, endorsements,
 *         user_trust_metrics
 * (outcome_verifications is on-ship)
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// authority_credentials — granted, domain-scoped badges
// ---------------------------------------------------------------------------
export const authorityCredentials = pgTable(
  'authority_credentials',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    kind: text('kind').notNull(),
    scope: text('scope'),
    evidenceBucket: text('evidence_bucket'),
    evidenceKey: text('evidence_key'),
    evidenceVisibility: text('evidence_visibility'),
    verifiedBy: uuid('verified_by'),
    verifiedAt: tstz('verified_at'),
    revokedAt: tstz('revoked_at'),
    expiresAt: tstz('expires_at'),
    // No DB FK — swavikas_tracks is on-ship (R1 fix 22 May 2026)
    sourceTrackId: uuid('source_track_id'),
    notes: text('notes'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxUserKind: index('authority_credentials_user_kind_idx').on(t.userId, t.kind),
    idxActive: index('authority_credentials_active_idx').on(t.userId),
  }),
);

export type AuthorityCredential = typeof authorityCredentials.$inferSelect;
export type NewAuthorityCredential = typeof authorityCredentials.$inferInsert;

// ---------------------------------------------------------------------------
// platform_roles — staff/admin role grants (RENAME ← moderator_roles)
// ---------------------------------------------------------------------------
export const platformRoles = pgTable(
  'platform_roles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    role: text('role').notNull(),
    scopeLocalityId: uuid('scope_locality_id'),
    scopeLanguage: text('scope_language'),
    scopeCategory: text('scope_category'),
    grantedBy: uuid('granted_by').notNull(),
    grantedAt: tstz('granted_at').defaultNow().notNull(),
    revokedAt: tstz('revoked_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxUserRole: index('platform_roles_user_role_idx').on(t.userId, t.role),
  }),
);

export type PlatformRole = typeof platformRoles.$inferSelect;
export type NewPlatformRole = typeof platformRoles.$inferInsert;

// ---------------------------------------------------------------------------
// endorsements — heavy, weighted, evidence-bearing endorsements
// Append-only: revocation = set revoked_at; no DELETE policy.
// ---------------------------------------------------------------------------
export const endorsements = pgTable(
  'endorsements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    userId: uuid('user_id').notNull(),
    kind: text('kind').notNull(),
    evidenceBucket: text('evidence_bucket'),
    evidenceKey: text('evidence_key'),
    evidenceVisibility: text('evidence_visibility'),
    comment: text('comment'),
    weight: numeric('weight', { precision: 8, scale: 4 }).notNull().default('1'),
    geoLat: numeric('geo_lat', { precision: 9, scale: 6 }),
    geoLng: numeric('geo_lng', { precision: 9, scale: 6 }),
    grantedAt: tstz('granted_at').defaultNow().notNull(),
    revokedAt: tstz('revoked_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // No updated_at — append-only; revoke = set revokedAt
  },
  (t) => ({
    idxEntityType: index('endorsements_entity_type_id_idx').on(t.entityType, t.entityId),
    idxUser: index('endorsements_user_idx').on(t.userId),
  }),
);

export type Endorsement = typeof endorsements.$inferSelect;
export type NewEndorsement = typeof endorsements.$inferInsert;

// ---------------------------------------------------------------------------
// user_trust_metrics — computed, cached trust scores
// ---------------------------------------------------------------------------
export const userTrustMetrics = pgTable('user_trust_metrics', {
  userId: uuid('user_id').primaryKey().notNull(),
  badgesCount: integer('badges_count').notNull().default(0),
  problemsReported: integer('problems_reported').notNull().default(0),
  validationsGiven: integer('validations_given').notNull().default(0),
  missionsLed: integer('missions_led').notNull().default(0),
  missionsSucceeded: integer('missions_succeeded').notNull().default(0),
  endorsementsReceivedWeighted: numeric('endorsements_received_weighted', {
    precision: 12,
    scale: 4,
  })
    .notNull()
    .default('0'),
  score: numeric('score', { precision: 10, scale: 4 }).notNull().default('0'),
  breakdown: jsonb('breakdown').default({}).notNull(),
  lastComputedAt: tstz('last_computed_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type UserTrustMetrics = typeof userTrustMetrics.$inferSelect;
export type NewUserTrustMetrics = typeof userTrustMetrics.$inferInsert;
