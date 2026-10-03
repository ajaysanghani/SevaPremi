const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export type EventJsonLdInput = {
  slug: string;
  title: string;
  description: string | null;
  venue: string;
  startsAt: string; // ISO 8601 with offset
  endsAt: string | null;
  capacity: number | null;
  locality: { slug: string; name: string };
  status: 'scheduled' | 'cancelled' | 'completed';
  rsvpCount: number;
  locale: string;
};

// schema.org Event — https://schema.org/Event. SevaPremi events are
// neighbourhood meetups: real-world, free, open to the public. We don't
// track ticket sales, so `offers` is omitted; `isAccessibleForFree=true`
// makes the gratis nature explicit.
export function buildEventJsonLd(input: EventJsonLdInput): Record<string, unknown> {
  const url = `${baseUrl}/${input.locale}/sneh-milan/${input.slug}`;
  const status =
    input.status === 'cancelled'
      ? 'https://schema.org/EventCancelled'
      : 'https://schema.org/EventScheduled';

  const json: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': url,
    name: input.title,
    url,
    startDate: input.startsAt,
    eventStatus: status,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    isAccessibleForFree: true,
    location: {
      '@type': 'Place',
      name: input.venue,
      address: {
        '@type': 'PostalAddress',
        addressLocality: input.locality.name,
        addressCountry: 'IN',
      },
    },
    organizer: {
      '@type': 'Organization',
      name: 'SevaPremi',
      url: baseUrl,
    },
  };

  if (input.endsAt) json.endDate = input.endsAt;
  if (input.description) json.description = input.description;
  if (input.capacity != null) {
    json.maximumAttendeeCapacity = input.capacity;
    json.remainingAttendeeCapacity = Math.max(0, input.capacity - input.rsvpCount);
  }

  return json;
}

export function jsonLdScript(json: Record<string, unknown>): string {
  return JSON.stringify(json).replace(/</g, '\\u003c');
}
