/**
 * v2 Validators · Cluster 10 · Events
 */
import { z } from 'zod';

export const EventKindEnum = z.enum([
  'community',
  'town_hall',
  'cleanup',
  'fundraiser',
  'awareness',
  'training',
  'other',
]);
export type EventKind = z.infer<typeof EventKindEnum>;

export const EventVisibilityEnum = z.enum(['public', 'unlisted', 'private']);
export type EventVisibility = z.infer<typeof EventVisibilityEnum>;

export const EventStatusEnum = z.enum(['scheduled', 'cancelled', 'completed', 'postponed']);
export type EventStatus = z.infer<typeof EventStatusEnum>;

export const EventRsvpStatusEnum = z.enum(['attending', 'maybe', 'declined']);
export type EventRsvpStatus = z.infer<typeof EventRsvpStatusEnum>;

export const EventInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  title: z.string().min(1).max(300),
  descriptionMd: z.string().optional(),
  kind: EventKindEnum.default('community'),
  hostId: z.string().uuid(),
  hostType: z.string().max(50).default('profile'),
  localityId: z.string().uuid().optional(),
  meetingPlaceId: z.string().uuid().optional(),
  onlineMeetingUrl: z.string().url().optional(),
  startsAt: z.date(),
  endsAt: z.date().optional(),
  allDay: z.boolean().default(false),
  timezone: z.string().max(50).default('Asia/Kolkata'),
  visibility: EventVisibilityEnum.default('public'),
  status: EventStatusEnum.default('scheduled'),
  maxAttendees: z.number().int().min(1).optional(),
  linkedEntityType: z.string().max(80).optional(),
  linkedEntityId: z.string().uuid().optional(),
  coverBucket: z.string().optional(),
  coverKey: z.string().optional(),
  coverVisibility: z.enum(['public', 'private', 'pii']).optional(),
  registrationRequired: z.boolean().default(false),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type EventInsert = z.infer<typeof EventInsertSchema>;

export const EventSelectSchema = EventInsertSchema.extend({
  id: z.string().uuid(),
  rsvpCount: z.number().int().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type EventSelect = z.infer<typeof EventSelectSchema>;

export const EventRsvpInsertSchema = z.object({
  id: z.string().uuid().optional(),
  eventId: z.string().uuid(),
  profileId: z.string().uuid(),
  status: EventRsvpStatusEnum.default('attending'),
  note: z.string().max(500).optional(),
});
export type EventRsvpInsert = z.infer<typeof EventRsvpInsertSchema>;

export const EventRsvpSelectSchema = EventRsvpInsertSchema.extend({
  id: z.string().uuid(),
  respondedAt: z.date(),
  updatedAt: z.date(),
});
export type EventRsvpSelect = z.infer<typeof EventRsvpSelectSchema>;
