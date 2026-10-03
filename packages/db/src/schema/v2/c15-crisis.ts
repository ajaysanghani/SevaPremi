/**
 * v2 Schema · Cluster 15 · Crisis events
 * Tables: crisis_events
 *
 * crisis_affected_localities and crisis_updates are [on-ship] per
 * migration-map Part 3b — created additively when the crisis detail UI ships.
 */
import { pgTable, uuid, text, timestamp, integer, index } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// crisis_events
// ---------------------------------------------------------------------------
export const crisisEvents = pgTable(
  'crisis_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').unique().notNull(),
    kind: text('kind').notNull(),
    severity: text('severity').notNull().default('moderate'),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    status: text('status').notNull().default('active'),
    startedAt: tstz('started_at').notNull(),
    endedAt: tstz('ended_at'),
    affectedCount: integer('affected_count'),
    reportedBy: uuid('reported_by'),
    verifiedBy: uuid('verified_by'),
    verifiedAt: tstz('verified_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxSlug: index('crisis_events_slug_idx').on(t.slug),
    idxStatus: index('crisis_events_status_idx').on(t.status),
    idxKind: index('crisis_events_kind_idx').on(t.kind),
  }),
);

export type CrisisEvent = typeof crisisEvents.$inferSelect;
export type NewCrisisEvent = typeof crisisEvents.$inferInsert;
