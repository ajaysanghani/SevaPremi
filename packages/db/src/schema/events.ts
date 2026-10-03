import { pgTable, uuid, text, timestamp, integer, primaryKey } from 'drizzle-orm/pg-core';

import { profiles } from './identity';
import { localities } from './posts';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// An event is an independent meetup — a top-level entity, not a child of
// circles. `linkedCircle*` is an optional polymorphic link to one of two
// circle families; no FK, since neither circle table exists yet.
// See .claude/plans/p2.21-events.md and migration 20260519000010_events.sql.
export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  localityId: uuid('locality_id')
    .references(() => localities.id)
    .notNull(),
  venue: text('venue').notNull(),
  startsAt: tstz('starts_at').notNull(),
  endsAt: tstz('ends_at'),
  hostId: uuid('host_id')
    .references(() => profiles.id, { onDelete: 'restrict' })
    .notNull(),
  linkedCircleType: text('linked_circle_type'),
  linkedCircleId: uuid('linked_circle_id'),
  visibility: text('visibility').default('public').notNull(),
  status: text('status').default('scheduled').notNull(),
  capacity: integer('capacity'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

// An RSVP row's existence means the user is attending the event. Un-RSVP is
// a DELETE; there is no status column. See migration
// 20260520000010_events_rsvps.sql.
export const eventsRsvps = pgTable(
  'events_rsvps',
  {
    eventId: uuid('event_id')
      .references(() => events.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.userId] })],
);

export type EventRsvp = typeof eventsRsvps.$inferSelect;
export type NewEventRsvp = typeof eventsRsvps.$inferInsert;
