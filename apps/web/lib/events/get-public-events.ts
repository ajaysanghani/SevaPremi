import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';

// Shape returned to RSC consumers. Snake-case from Postgres, kept as-is to
// match the rest of the codebase's RSC fetches (problems/get-public-problems
// etc.). RSVP count is denormalised in the response as `rsvp_count`.
export type PublicEvent = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  visibility: 'public' | 'members_only';
  status: 'scheduled' | 'cancelled' | 'completed';
  capacity: number | null;
  linked_circle_type: 'action_circle' | 'local_circle' | null;
  linked_circle_id: string | null;
  host_id: string;
  locality: {
    id: string;
    slug: string;
    name: string;
    layer: string;
    // Currently always null — the v2 localities table stores position as a
    // PostGIS `center` geography, not lat/lng columns. Kept nullable so the
    // discovery page's distance sort (lib/events/geo-distance.ts) degrades to
    // "All India" until a coords view/RPC exposes real coordinates.
    lat: string | null;
    lng: string | null;
  };
  rsvp_count: number;
};

// This SELECT is reconciled to the v2 schema (c10 events / c3 localities). The
// v2 cutover renamed several v1 columns this file was originally written
// against: description→description_md, capacity→max_attendees,
// linked_circle_{type,id}→linked_entity_{type,id}, localities.type→layer, and
// dropped events.venue (now meeting_place_id → meeting_places, or an online
// URL). Event coordinates live on `events.lat/lng` (numeric), so "near me"
// distance sorting works off the event's own point.
const EVENT_COLUMNS = `
  id, slug, title, description_md,
  starts_at, ends_at, visibility, status, max_attendees,
  linked_entity_type, linked_entity_id, host_id, lat, lng, online_meeting_url,
  rsvp_count,
  locality:localities!inner ( id, slug, name, layer ),
  meeting_place:meeting_places ( name )
`;
// NOTE: rsvp_count is read from the denormalised events.rsvp_count column
// rather than an event_rsvps(count) embed — the public list uses the anon
// client, which has no SELECT grant on event_rsvps (and granting it would
// expose individual RSVP user_ids). The denormalised column is not yet
// trigger-maintained, so counts can lag; a maintaining trigger is a follow-up.

type LocalityRow = {
  id: string;
  slug: string;
  name: string;
  layer: string;
};

type MeetingPlaceRow = { name: string };

type RowFromSupabase = {
  id: string;
  slug: string;
  title: string;
  description_md: string | null;
  starts_at: string;
  ends_at: string | null;
  visibility: 'public' | 'members_only';
  status: 'scheduled' | 'cancelled' | 'completed';
  max_attendees: number | null;
  linked_entity_type: 'action_circle' | 'local_circle' | null;
  linked_entity_id: string | null;
  host_id: string;
  // numeric(9,6) in Postgres → string in the JS client; null until geocoded.
  lat: string | null;
  lng: string | null;
  online_meeting_url: string | null;
  rsvp_count: number | null;
  locality: LocalityRow | LocalityRow[];
  meeting_place: MeetingPlaceRow | MeetingPlaceRow[] | null;
};

function mapRow(row: RowFromSupabase): PublicEvent {
  const locality = Array.isArray(row.locality) ? row.locality[0]! : row.locality;
  const meetingPlace = Array.isArray(row.meeting_place) ? row.meeting_place[0] : row.meeting_place;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description_md,
    venue: meetingPlace?.name ?? row.online_meeting_url ?? '',
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    visibility: row.visibility,
    status: row.status,
    capacity: row.max_attendees,
    linked_circle_type: row.linked_entity_type,
    linked_circle_id: row.linked_entity_id,
    host_id: row.host_id,
    locality: {
      id: locality.id,
      slug: locality.slug,
      name: locality.name,
      layer: locality.layer,
      // Distance sort uses the event's own point (events.lat/lng).
      lat: row.lat,
      lng: row.lng,
    },
    rsvp_count: row.rsvp_count ?? 0,
  };
}

// Upcoming public + scheduled events, soonest first, across all localities.
// Cached for 120s with the 'events-list' tag — invalidated on write via the
// rsvp Server Action and any event-create flow that ships later.
export const getUpcomingPublicEvents = unstable_cache(
  async (): Promise<PublicEvent[]> => {
    const supabase = createPublicClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_COLUMNS)
      .eq('visibility', 'public')
      .eq('status', 'scheduled')
      .gte('starts_at', nowIso)
      .order('starts_at', { ascending: true })
      .limit(200);

    if (error) {
      console.error('[events] getUpcomingPublicEvents failed', error);
      return [];
    }
    return (data as unknown as RowFromSupabase[] | null)?.map(mapRow) ?? [];
  },
  ['public-events'],
  { tags: ['events-list'], revalidate: 120 },
);

// Single public event by slug, for the /events/[slug] detail page.
// Returns null on not-found or DB error. members_only events are NOT
// returned by this helper — the detail page handles them via createClient()
// directly with the user's session.
export const getPublicEventBySlug = unstable_cache(
  async (slug: string): Promise<PublicEvent | null> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_COLUMNS)
      .eq('slug', slug)
      .eq('visibility', 'public')
      .maybeSingle();

    if (error || !data) return null;
    return mapRow(data as unknown as RowFromSupabase);
  },
  ['public-event-by-slug'],
  { tags: ['events-list'], revalidate: 120 },
);

// Slugs only — for generateStaticParams. Limited to the first 200 public
// upcoming events to keep build times sane; the rest render on-demand.
export const getPublicEventSlugs = unstable_cache(
  async (): Promise<string[]> => {
    const supabase = createPublicClient();
    const nowIso = new Date().toISOString();
    const { data } = await supabase
      .from('events')
      .select('slug')
      .eq('visibility', 'public')
      .eq('status', 'scheduled')
      .gte('starts_at', nowIso)
      .order('starts_at', { ascending: true })
      .limit(200);
    return (data ?? []).map((r) => r.slug as string);
  },
  ['public-event-slugs'],
  { tags: ['events-list'], revalidate: 600 },
);
