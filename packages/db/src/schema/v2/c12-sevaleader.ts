/**
 * v2 Schema · Cluster 12 · SevaLeaders
 * Tables: sevaleader_profiles
 * (sevaleader_availability: on-ship [fwd])
 */
import { pgTable, uuid, text, timestamp, integer, numeric } from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// sevaleader_profiles — nightly-computed SevaLeader projection
// ---------------------------------------------------------------------------
export const sevaleaderProfiles = pgTable('sevaleader_profiles', {
  profileId: uuid('profile_id').primaryKey().notNull(),
  sevaleaderKinds: text('sevaleader_kinds').array().notNull().default([]),
  solutionsAuthored: integer('solutions_authored').notNull().default(0),
  circlesLed: integer('circles_led').notNull().default(0),
  domains: text('domains').array().notNull().default([]),
  score: numeric('score', { precision: 10, scale: 4 }).notNull().default('0'),
  formulaVersion: integer('formula_version').notNull().default(1),
  lastComputedAt: tstz('last_computed_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type SevaleaderProfile = typeof sevaleaderProfiles.$inferSelect;
export type NewSevaleaderProfile = typeof sevaleaderProfiles.$inferInsert;
