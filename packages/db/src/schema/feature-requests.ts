import { pgTable, uuid, text, integer, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { profiles } from './identity';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

export const featureRequests = pgTable('feature_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  locale: text('locale').notNull().default('en'),
  requesterId: uuid('requester_id').references(() => profiles.id),
  status: text('status').notNull().default('new'),
  voteCount: integer('vote_count').notNull().default(0),
  ownerUserId: uuid('owner_user_id').references(() => profiles.id),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type DbFeatureRequest = typeof featureRequests.$inferSelect;
export type NewFeatureRequest = typeof featureRequests.$inferInsert;

export const featureRequestVotes = pgTable(
  'feature_request_votes',
  {
    featureRequestId: uuid('feature_request_id')
      .notNull()
      .references(() => featureRequests.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.featureRequestId, t.userId] })],
);

export type FeatureRequestVote = typeof featureRequestVotes.$inferSelect;

export const featureRequestComments = pgTable('feature_request_comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  featureRequestId: uuid('feature_request_id')
    .notNull()
    .references(() => featureRequests.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  moderationStatus: text('moderation_status').notNull().default('visible'),
  createdAt: tstz('created_at').defaultNow().notNull(),
});

export type FeatureRequestComment = typeof featureRequestComments.$inferSelect;
