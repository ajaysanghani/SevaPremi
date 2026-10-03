import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';
import { haversineKm, parseLatLng, type LatLng } from '@/lib/events/geo-distance';

export type PublicActionCircle = {
  id: string;
  slug: string;
  name: string;
  description_md: string | null;
  status: string;
  changeleader_count: number;
  member_count: number;
  created_at: string;
  // Set only on the problem-scoped, viewer-aware path (near→far). km from the
  // viewer's selected location to the circle's locality; null when either has
  // no coordinates.
  distance_km?: number | null;
  // Associated orgs/NGOs preview for the card avatar stack (Slice 4).
  org_count?: number;
  orgs?: { id: string; name: string }[];
};

// Attach an org/NGO preview (count + first few names) to each circle for the
// card avatar stack. Two anon reads (RLS scopes both): links on public circles,
// then the org names. Dedupes an org that appears under multiple relations.
async function attachOrgs(
  supabase: ReturnType<typeof createPublicClient>,
  circles: PublicActionCircle[],
): Promise<PublicActionCircle[]> {
  if (circles.length === 0) return circles;
  const { data: links } = await supabase
    .from('entity_stakeholders')
    .select('entity_id, stakeholder_id')
    .eq('entity_type', 'action_circle')
    .in(
      'entity_id',
      circles.map((c) => c.id),
    );
  if (!links || links.length === 0) return circles;

  const orgIds = [...new Set(links.map((l) => l.stakeholder_id as string))];
  const { data: orgRows } = await supabase
    .from('stakeholders')
    .select('id, name')
    .in('id', orgIds)
    .is('deleted_at', null);
  const nameById = new Map((orgRows ?? []).map((o) => [o.id as string, o.name as string]));

  const byCircle = new Map<string, { id: string; name: string }[]>();
  for (const l of links) {
    const sid = l.stakeholder_id as string;
    const name = nameById.get(sid);
    if (!name) continue;
    const arr = byCircle.get(l.entity_id as string) ?? [];
    if (!arr.some((o) => o.id === sid)) arr.push({ id: sid, name });
    byCircle.set(l.entity_id as string, arr);
  }

  return circles.map((c) => {
    const arr = byCircle.get(c.id) ?? [];
    return { ...c, org_count: arr.length, orgs: arr.slice(0, 3) };
  });
}

// All public recruiting/running circles, cached and tagged so the create
// server action can bust the cache immediately after a new circle is saved.
export const getPublicActionCircles = unstable_cache(
  async (): Promise<PublicActionCircle[]> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('action_circles')
      .select(
        'id, slug, name, description_md, status, changeleader_count, member_count, created_at',
      )
      .eq('visibility', 'public')
      .is('deleted_at', null)
      .in('status', ['recruiting', 'running', 'stalled'])
      .order('created_at', { ascending: false })
      .limit(50);
    return attachOrgs(supabase, (data ?? []) as PublicActionCircle[]);
  },
  ['public-action-circles'],
  { tags: ['action-circles-list'], revalidate: 60 },
);

// Public circles linked to a single problem (via action_circle_problems), for
// the /action-circles?problem=<slug> funnel view. Per-request (not cached):
// the scope is problem-specific, the set is small, and ordering depends on the
// viewer's location. RLS scopes action_circle_problems to links on public
// circles; we additionally gate on visibility/status for defense-in-depth.
//
// When a viewer point is supplied, circles are ordered NEAR→FAR by great-circle
// distance from the viewer to each circle's locality (coordinate-less circles
// sink to the bottom, newest-first among themselves). Without a viewer point we
// fall back to newest-first.
export async function getActionCirclesForProblem(
  problemId: string,
  viewer?: LatLng | null,
): Promise<PublicActionCircle[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('action_circle_problems')
    .select(
      `action_circles!inner (
        id, slug, name, description_md, status,
        changeleader_count, member_count, created_at, visibility, deleted_at,
        locality:localities ( lat, lng )
      )`,
    )
    .eq('content_id', problemId)
    .eq('action_circles.visibility', 'public')
    .is('action_circles.deleted_at', null)
    .in('action_circles.status', ['recruiting', 'running', 'stalled']);

  const rows = (data as unknown as Array<{ action_circles: Record<string, unknown> }>) ?? [];
  const circles: PublicActionCircle[] = rows
    .map((row) => row.action_circles)
    .filter(Boolean)
    .map((c) => {
      const localityRaw = (c as { locality?: unknown }).locality;
      const locality = (Array.isArray(localityRaw) ? localityRaw[0] : localityRaw) as
        | { lat: string | number | null; lng: string | number | null }
        | undefined;
      const point = locality ? parseLatLng(locality.lat, locality.lng) : null;
      return {
        id: c.id as string,
        slug: c.slug as string,
        name: c.name as string,
        description_md: (c.description_md as string | null) ?? null,
        status: c.status as string,
        changeleader_count: (c.changeleader_count as number) ?? 0,
        member_count: (c.member_count as number) ?? 0,
        created_at: c.created_at as string,
        distance_km: viewer && point ? haversineKm(viewer, point) : null,
      };
    });

  return attachOrgs(supabase, orderCirclesNearToFar(circles, Boolean(viewer)));
}

// Pure ordering: with a viewer, nearest first; coordinate-less circles sink to
// the bottom, newest-first among themselves. Without a viewer, newest-first.
// Exported for unit testing the comparator without a DB round-trip.
export function orderCirclesNearToFar<
  T extends { distance_km?: number | null; created_at: string },
>(circles: T[], hasViewer: boolean): T[] {
  return [...circles].sort((a, b) => {
    if (hasViewer) {
      const ad = a.distance_km;
      const bd = b.distance_km;
      if (ad != null && bd != null) return ad - bd;
      if (ad != null) return -1;
      if (bd != null) return 1;
    }
    return b.created_at.localeCompare(a.created_at);
  });
}
