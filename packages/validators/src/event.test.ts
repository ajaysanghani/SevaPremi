import { describe, it, expect } from 'vitest';
import {
  EVENT_VISIBILITIES,
  EVENT_STATUSES,
  LINKED_CIRCLE_TYPES,
  createEventSchema,
  updateEventSchema,
  rsvpToEventSchema,
} from './event';

const validEvent = {
  slug: 'june-street-potluck',
  title: 'June Street Potluck',
  description: 'One shared table, many kitchens.',
  locality_id: '00000000-0000-0000-0000-000000000001',
  venue: 'Ramana Nagar Community Hall',
  starts_at: '2026-09-01T10:00:00+05:30',
  ends_at: '2026-09-01T12:00:00+05:30',
  visibility: 'public' as const,
  capacity: 50,
};

describe('event enums', () => {
  it('exposes the visibility, status and circle-type vocabularies', () => {
    expect(EVENT_VISIBILITIES).toEqual(['public', 'members_only']);
    expect(EVENT_STATUSES).toEqual(['scheduled', 'cancelled', 'completed']);
    expect(LINKED_CIRCLE_TYPES).toEqual(['action_circle', 'local_circle']);
  });
});

describe('createEventSchema', () => {
  it('accepts a valid event', () => {
    expect(createEventSchema.safeParse(validEvent).success).toBe(true);
  });

  it('defaults visibility to public when omitted', () => {
    const { visibility: _drop, ...withoutVisibility } = validEvent;
    const result = createEventSchema.safeParse(withoutVisibility);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.visibility).toBe('public');
  });

  it('accepts an event with no ends_at', () => {
    const { ends_at: _drop, ...withoutEnd } = validEvent;
    expect(createEventSchema.safeParse(withoutEnd).success).toBe(true);
  });

  it('rejects a title shorter than 3 chars', () => {
    expect(createEventSchema.safeParse({ ...validEvent, title: 'hi' }).success).toBe(false);
  });

  it('rejects a non-kebab slug', () => {
    expect(createEventSchema.safeParse({ ...validEvent, slug: 'June Potluck' }).success).toBe(
      false,
    );
  });

  it('rejects a non-uuid locality_id', () => {
    expect(createEventSchema.safeParse({ ...validEvent, locality_id: 'tiru' }).success).toBe(false);
  });

  it('rejects capacity of zero or below', () => {
    expect(createEventSchema.safeParse({ ...validEvent, capacity: 0 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validEvent, capacity: -5 }).success).toBe(false);
  });

  it('rejects a starts_at that is not an ISO datetime', () => {
    expect(createEventSchema.safeParse({ ...validEvent, starts_at: '2026-09-01' }).success).toBe(
      false,
    );
  });

  it('rejects the server-controlled status key (strict)', () => {
    expect(createEventSchema.safeParse({ ...validEvent, status: 'scheduled' }).success).toBe(false);
  });

  it('rejects ends_at on or before starts_at', () => {
    const onStart = createEventSchema.safeParse({
      ...validEvent,
      ends_at: validEvent.starts_at,
    });
    const beforeStart = createEventSchema.safeParse({
      ...validEvent,
      ends_at: '2026-09-01T09:00:00+05:30',
    });
    expect(onStart.success).toBe(false);
    expect(beforeStart.success).toBe(false);
  });

  it('accepts a fully-set circle link', () => {
    const result = createEventSchema.safeParse({
      ...validEvent,
      linked_circle_type: 'action_circle',
      linked_circle_id: '00000000-0000-0000-0000-0000000000c1',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a half-set circle link (type without id)', () => {
    expect(
      createEventSchema.safeParse({ ...validEvent, linked_circle_type: 'local_circle' }).success,
    ).toBe(false);
  });

  it('rejects a half-set circle link (id without type)', () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        linked_circle_id: '00000000-0000-0000-0000-0000000000c1',
      }).success,
    ).toBe(false);
  });
});

describe('updateEventSchema', () => {
  it('accepts an id-only patch', () => {
    expect(
      updateEventSchema.safeParse({ id: '00000000-0000-0000-0000-000000000009' }).success,
    ).toBe(true);
  });

  it('accepts a status patch (status IS editable post-create)', () => {
    expect(
      updateEventSchema.safeParse({
        id: '00000000-0000-0000-0000-000000000009',
        status: 'cancelled',
      }).success,
    ).toBe(true);
  });

  it('rejects an unknown status value', () => {
    expect(
      updateEventSchema.safeParse({
        id: '00000000-0000-0000-0000-000000000009',
        status: 'postponed',
      }).success,
    ).toBe(false);
  });

  it('still enforces ends-after-starts on a partial update', () => {
    expect(
      updateEventSchema.safeParse({
        id: '00000000-0000-0000-0000-000000000009',
        starts_at: '2026-09-01T12:00:00+05:30',
        ends_at: '2026-09-01T10:00:00+05:30',
      }).success,
    ).toBe(false);
  });

  it('still enforces the both-or-neither circle link on a partial update', () => {
    expect(
      updateEventSchema.safeParse({
        id: '00000000-0000-0000-0000-000000000009',
        linked_circle_type: 'action_circle',
      }).success,
    ).toBe(false);
  });
});

describe('rsvpToEventSchema', () => {
  it('accepts a valid event_id', () => {
    expect(
      rsvpToEventSchema.safeParse({ event_id: '00000000-0000-0000-0000-000000000009' }).success,
    ).toBe(true);
  });

  it('rejects a non-uuid event_id', () => {
    expect(rsvpToEventSchema.safeParse({ event_id: 'event-9' }).success).toBe(false);
  });

  it('rejects a user_id key — the acting user comes from auth, not the payload', () => {
    expect(
      rsvpToEventSchema.safeParse({
        event_id: '00000000-0000-0000-0000-000000000009',
        user_id: '00000000-0000-0000-0000-000000000001',
      }).success,
    ).toBe(false);
  });
});
