/**
 * v2 Schema · Cluster 10 · Events
 * Tables: events (extended), event_rsvps (RENAME from events_rsvps)
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// events — extended v2 with full polymorphic host + content link
// ---------------------------------------------------------------------------
export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    descriptionMd: text('description_md'),
    kind: text('kind').notNull().default('community'),
    hostId: uuid('host_id').notNull(),
    hostType: text('host_type').notNull().default('profile'),
    localityId: uuid('locality_id'),
    meetingPlaceId: uuid('meeting_place_id'),
    onlineMeetingUrl: text('online_meeting_url'),
    startsAt: tstz('starts_at').notNull(),
    endsAt: tstz('ends_at'),
    allDay: boolean('all_day').notNull().default(false),
    timezone: text('timezone').notNull().default('Asia/Kolkata'),
    visibility: text('visibility').notNull().default('public'),
    status: text('status').notNull().default('scheduled'),
    maxAttendees: integer('max_attendees'),
    rsvpCount: integer('rsvp_count').notNull().default(0),
    // linked content (action circle / problem)
    linkedEntityType: text('linked_entity_type'),
    linkedEntityId: uuid('linked_entity_id'),
    coverBucket: text('cover_bucket'),
    coverKey: text('cover_key'),
    coverVisibility: text('cover_visibility'),
    registrationRequired: boolean('registration_required').notNull().default(false),
    lat: numeric('lat', { precision: 9, scale: 6 }),
    lng: numeric('lng', { precision: 9, scale: 6 }),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxHost: index('events_host_idx').on(t.hostId, t.hostType),
    idxLocality: index('events_locality_idx').on(t.localityId),
    idxStartsAt: index('events_starts_at_idx').on(t.startsAt),
    idxStatus: index('events_status_idx').on(t.status, t.visibility),
  }),
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

// ---------------------------------------------------------------------------
// event_rsvps (RENAME ← events_rsvps)
// ---------------------------------------------------------------------------
export const eventRsvps = pgTable(
  'event_rsvps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    status: text('status').notNull().default('attending'),
    note: text('note'),
    respondedAt: tstz('responded_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxEvent: index('event_rsvps_event_idx').on(t.eventId),
    idxProfile: index('event_rsvps_profile_idx').on(t.profileId),
  }),
);

export type EventRsvp = typeof eventRsvps.$inferSelect;
export type NewEventRsvp = typeof eventRsvps.$inferInsert;
