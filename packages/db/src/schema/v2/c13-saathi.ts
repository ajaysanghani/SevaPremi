/**
 * v2 Schema · Cluster 13 · Saathi field network
 * Tables: saathi_assignments, seva_hours_ledger
 * (saathi_cohorts, cohort_members, care_pods, care_checkins, etc.: on-ship [fwd])
 */
import { pgTable, uuid, text, timestamp, numeric, index } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// saathi_assignments — Mandate axis (who leads where; saathi-hierarchy.md)
// ---------------------------------------------------------------------------
export const saathiAssignments = pgTable(
  'saathi_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    localityId: uuid('locality_id').notNull(),
    scopeLayer: text('scope_layer').notNull(),
    role: text('role').notNull(),
    custodyKind: text('custody_kind'),
    solutionCategoryId: uuid('solution_category_id'),
    // term stored as text range; no daterange type in Drizzle without customType
    termStart: text('term_start'),
    termEnd: text('term_end'),
    endorsedBy: uuid('endorsed_by'),
    status: text('status').notNull().default('active'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxProfile: index('saathi_assignments_profile_idx').on(t.profileId),
    idxLocality: index('saathi_assignments_locality_idx').on(t.localityId),
  }),
);

export type SaathiAssignment = typeof saathiAssignments.$inferSelect;
export type NewSaathiAssignment = typeof saathiAssignments.$inferInsert;

// ---------------------------------------------------------------------------
// seva_hours_ledger — uniform time-contribution ledger for ALL SevaPremi
// ---------------------------------------------------------------------------
export const sevaHoursLedger = pgTable(
  'seva_hours_ledger',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull(),
    kind: text('kind').notNull(),
    hoursEarned: numeric('hours_earned', { precision: 8, scale: 2 }).notNull(),
    sourceEntityType: text('source_entity_type'),
    sourceEntityId: uuid('source_entity_id'),
    earnedAt: tstz('earned_at').defaultNow().notNull(),
    verifiedBy: uuid('verified_by'),
    redemptionId: uuid('redemption_id'),
    status: text('status').notNull().default('pending'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxProfile: index('seva_hours_ledger_profile_idx').on(t.profileId),
    idxStatus: index('seva_hours_ledger_status_idx').on(t.profileId, t.status),
  }),
);

export type SevaHoursLedgerEntry = typeof sevaHoursLedger.$inferSelect;
export type NewSevaHoursLedgerEntry = typeof sevaHoursLedger.$inferInsert;
