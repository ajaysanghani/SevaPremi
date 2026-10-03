/**
 * v2 Schema · Cluster 9 · Local Circles
 * Tables: circle_formats, local_circles, local_circle_members,
 *         local_circle_meetups, local_circle_meetup_rsvps, meeting_places
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// circle_formats — the curated catalog (the "movie"); one format runs across
// many localities. Shared by Sneh Milan + Samaj Vikas via the `unit` discriminator.
// See ADR 013.
// ---------------------------------------------------------------------------
export const circleFormats = pgTable(
  'circle_formats',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    unit: text('unit').notNull(), // 'sevamilan' | 'swavikas'
    name: text('name').notNull(),
    tagline: text('tagline'),
    descriptionMd: text('description_md'),
    icon: text('icon'),
    helpSlug: text('help_slug'),
    sortOrder: integer('sort_order').notNull().default(0),
    status: text('status').notNull().default('active'), // 'draft' | 'active' | 'archived'
    pricingModel: text('pricing_model').notNull().default('free'), // 'free' | 'pwyw' | 'fixed'
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
    deletedAt: tstz('deleted_at'),
  },
  (t) => ({
    idxUnitStatus: index('circle_formats_unit_status_idx').on(t.unit, t.status, t.sortOrder),
  }),
);

export type CircleFormat = typeof circleFormats.$inferSelect;
export type NewCircleFormat = typeof circleFormats.$inferInsert;

// ---------------------------------------------------------------------------
// local_circles — neighbourhood meetup circles (a "chapter" of a format)
// ---------------------------------------------------------------------------
export const localCircles = pgTable(
  'local_circles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    descriptionMd: text('description_md'),
    localityId: uuid('locality_id').notNull(),
    formatId: uuid('format_id'), // → circle_formats.id; null = legacy/un-typed circle
    meetingPlaceId: uuid('meeting_place_id'),
    coverBucket: text('cover_bucket'),
    coverKey: text('cover_key'),
    coverVisibility: text('cover_visibility'),
    membershipFeeYearly: integer('membership_fee_yearly').notNull().default(365),
    pricingModel: text('pricing_model'), // null = inherit format default
    isActive: boolean('is_active').notNull().default(true),
    memberCount: integer('member_count').notNull().default(0),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxLocality: index('local_circles_locality_idx').on(t.localityId),
    idxFormat: index('local_circles_format_idx').on(t.formatId),
  }),
);

export type LocalCircle = typeof localCircles.$inferSelect;
export type NewLocalCircle = typeof localCircles.$inferInsert;

// ---------------------------------------------------------------------------
// local_circle_members
// ---------------------------------------------------------------------------
export const localCircleMembers = pgTable(
  'local_circle_members',
  {
    circleId: uuid('circle_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    role: text('role').notNull().default('member'),
    membershipYear: integer('membership_year').notNull(),
    paidAt: tstz('paid_at'),
    razorpayPaymentId: text('razorpay_payment_id'),
    joinedAt: tstz('joined_at').defaultNow().notNull(),
    leftAt: tstz('left_at'),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.circleId, t.profileId] }),
    idxYear: index('local_circle_members_year_idx').on(t.circleId, t.membershipYear),
  }),
);

export type LocalCircleMember = typeof localCircleMembers.$inferSelect;
export type NewLocalCircleMember = typeof localCircleMembers.$inferInsert;

// ---------------------------------------------------------------------------
// local_circle_meetups
// ---------------------------------------------------------------------------
export const localCircleMeetups = pgTable(
  'local_circle_meetups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    circleId: uuid('circle_id').notNull(),
    title: text('title').notNull(),
    descriptionMd: text('description_md'),
    meetingPlaceId: uuid('meeting_place_id'),
    scheduledAt: tstz('scheduled_at').notNull(),
    durationMinutes: integer('duration_minutes').notNull().default(60),
    agenda: text('agenda'),
    minutesMd: text('minutes_md'),
    status: text('status').notNull().default('scheduled'),
    pricingModel: text('pricing_model'), // null = inherit chapter default
    suggestedAmountPaise: integer('suggested_amount_paise'), // PWYW hint
    fixedAmountPaise: integer('fixed_amount_paise'),
    collectionMode: text('collection_mode').notNull().default('none'), // 'none' | 'online' | 'offline'
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCircleDate: index('local_circle_meetups_circle_date_idx').on(t.circleId, t.scheduledAt),
  }),
);

export type LocalCircleMeetup = typeof localCircleMeetups.$inferSelect;
export type NewLocalCircleMeetup = typeof localCircleMeetups.$inferInsert;

// ---------------------------------------------------------------------------
// local_circle_meetup_rsvps
// ---------------------------------------------------------------------------
export const localCircleMeetupRsvps = pgTable(
  'local_circle_meetup_rsvps',
  {
    meetupId: uuid('meetup_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    status: text('status').notNull().default('attending'),
    respondedAt: tstz('responded_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.meetupId, t.profileId] }),
  }),
);

export type LocalCircleMeetupRsvp = typeof localCircleMeetupRsvps.$inferSelect;
export type NewLocalCircleMeetupRsvp = typeof localCircleMeetupRsvps.$inferInsert;

// ---------------------------------------------------------------------------
// meeting_places — physical venues (PII: address)
// ---------------------------------------------------------------------------
export const meetingPlaces = pgTable(
  'meeting_places',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    address: text('address'),
    localityId: uuid('locality_id'),
    lat: numeric('lat', { precision: 9, scale: 6 }),
    lng: numeric('lng', { precision: 9, scale: 6 }),
    capacity: integer('capacity'),
    amenities: text('amenities').array().notNull().default([]),
    addedBy: uuid('added_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxLocality: index('meeting_places_locality_idx').on(t.localityId),
  }),
);

export type MeetingPlace = typeof meetingPlaces.$inferSelect;
export type NewMeetingPlace = typeof meetingPlaces.$inferInsert;
