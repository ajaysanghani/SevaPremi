import { pgTable, uuid, text, timestamp, boolean, integer, primaryKey } from 'drizzle-orm/pg-core';

import { profiles } from './identity';
import { posts, localities } from './posts';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

export const stakeholders = pgTable('stakeholders', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  jurisdictionScope: text('jurisdiction_scope').default('locality').notNull(),
  localityId: uuid('locality_id').references(() => localities.id),
  pincode: text('pincode'),
  district: text('district'),
  state: text('state'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  website: text('website'),
  description: text('description'),
  verified: boolean('verified').default(false).notNull(),
  verifiedBy: uuid('verified_by').references(() => profiles.id),
  verifiedAt: tstz('verified_at'),
  createdBy: uuid('created_by')
    .references(() => profiles.id)
    .notNull(),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
  category: text('category'),
  jurisdictionValue: text('jurisdiction_value'),
  mandateSummary: text('mandate_summary'),
  primaryLever: text('primary_lever'),
  citizenGrievanceChannel: text('citizen_grievance_channel'),
  keyPrograms: text('key_programs'),
  lastVerifiedYear: integer('last_verified_year'),
  notes: text('notes'),
  stateCode: text('state_code'),
  citySlug: text('city_slug'),
  source: text('source'),
  logoUrl: text('logo_url'),
});

export type Stakeholder = typeof stakeholders.$inferSelect;
export type NewStakeholder = typeof stakeholders.$inferInsert;

export const problemStakeholders = pgTable(
  'problem_stakeholders',
  {
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    stakeholderId: uuid('stakeholder_id')
      .references(() => stakeholders.id, { onDelete: 'cascade' })
      .notNull(),
    relevance: text('relevance').notNull(),
    addedBy: uuid('added_by')
      .references(() => profiles.id)
      .notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
    notifiedAt: tstz('notified_at'),
  },
  (t) => [primaryKey({ columns: [t.postId, t.stakeholderId, t.relevance] })],
);

export type ProblemStakeholder = typeof problemStakeholders.$inferSelect;
export type NewProblemStakeholder = typeof problemStakeholders.$inferInsert;
