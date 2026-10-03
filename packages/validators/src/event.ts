import { z } from 'zod';

// An event is an independent meetup. See .claude/plans/p2.21-events.md.

export const EVENT_VISIBILITIES = ['public', 'members_only'] as const;
export const eventVisibility = z.enum(EVENT_VISIBILITIES);
export type EventVisibility = z.infer<typeof eventVisibility>;

export const EVENT_STATUSES = ['scheduled', 'cancelled', 'completed'] as const;
export const eventStatus = z.enum(EVENT_STATUSES);
export type EventStatus = z.infer<typeof eventStatus>;

// The two circle families an event may optionally attach to. Neither has a
// table yet — the link is polymorphic and unvalidated against rows for now.
export const LINKED_CIRCLE_TYPES = ['action_circle', 'local_circle'] as const;
export const linkedCircleType = z.enum(LINKED_CIRCLE_TYPES);
export type LinkedCircleType = z.infer<typeof linkedCircleType>;

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);
const isoDateTime = z.string().datetime({ offset: true });

const eventFields = {
  slug: z
    .string()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .optional(), // server-generated from title if omitted
  title: trimmed(3, 200),
  description: z.string().trim().max(4000).optional(),
  locality_id: z.string().uuid(),
  venue: trimmed(2, 200),
  starts_at: isoDateTime,
  ends_at: isoDateTime.optional(),
  linked_circle_type: linkedCircleType.optional(),
  linked_circle_id: z.string().uuid().optional(),
  visibility: eventVisibility.default('public'),
  capacity: z.number().int().positive().optional(),
};

// A circle link is either fully set or fully absent — never half.
const circleLinkComplete = (v: { linked_circle_type?: string; linked_circle_id?: string }) =>
  (v.linked_circle_type == null) === (v.linked_circle_id == null);

// An event cannot end before (or exactly when) it starts.
const endsAfterStarts = (v: { starts_at?: string; ends_at?: string }) =>
  v.starts_at == null || v.ends_at == null || new Date(v.ends_at) > new Date(v.starts_at);

const CIRCLE_LINK_ERROR = {
  message: 'linked_circle_type and linked_circle_id must both be set or both omitted',
  path: ['linked_circle_id'],
};
const ENDS_ERROR = { message: 'ends_at must be after starts_at', path: ['ends_at'] };

// `status` is intentionally absent — a new event is always 'scheduled', set
// server-side. `.strict()` rejects it (and any other unknown key) on insert.
export const createEventSchema = z
  .object(eventFields)
  .strict()
  .refine(circleLinkComplete, CIRCLE_LINK_ERROR)
  .refine(endsAfterStarts, ENDS_ERROR);

export type CreateEvent = z.infer<typeof createEventSchema>;

export const updateEventSchema = z
  .object({ ...eventFields, status: eventStatus })
  .partial()
  .extend({ id: z.string().uuid() })
  .strict()
  .refine(circleLinkComplete, CIRCLE_LINK_ERROR)
  .refine(endsAfterStarts, ENDS_ERROR);

export type UpdateEvent = z.infer<typeof updateEventSchema>;

// RSVP / un-RSVP — the acting user is taken from auth, never the payload.
export const rsvpToEventSchema = z.object({ event_id: z.string().uuid() }).strict();

export type RsvpToEvent = z.infer<typeof rsvpToEventSchema>;
