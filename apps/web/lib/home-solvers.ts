import { createPublicClient } from '@/lib/supabase/server';
import {
  facetCardFromRow,
  type FacetCardData,
  type FacetProfileRow,
} from '@/lib/marketplace/facet-display';

export type SolverKind = 'expert' | 'innovator';
export type SolverCard = FacetCardData & { kind: SolverKind };

// profile_facets columns to hydrate a face card. Mirrors the /solution-experts
// loader select; never selects created_by (can be an editorial uuid).
const SELECT =
  'profile_id, headline, summary_md, tags, data, featured, profiles!inner(username, display_name, avatar_url)';

async function listedFacets(kind: SolverKind, limit: number): Promise<SolverCard[]> {
  // Public (cookieless) client so the home page stays statically ISR-rendered.
  // RLS exposes profile_facets rows to anon only when status='listed'.
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('profile_facets')
    .select(SELECT)
    .eq('facet_kind', kind)
    .eq('status', 'listed')
    .order('featured', { ascending: false })
    .order('sort_position', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(limit);

  return ((data ?? []) as unknown as FacetProfileRow[])
    .map(facetCardFromRow)
    .filter((c): c is FacetCardData => c !== null)
    .map((c) => ({ ...c, kind }));
}

/**
 * Interleave two already-sorted (featured-first) solver lists into one, capped at
 * `limit`. Alternating expert/innovator surfaces both kinds and keeps each list's
 * featured entries near the top. Pure — unit-tested in home-solvers.test.ts.
 */
export function interleaveSolvers(
  experts: SolverCard[],
  innovators: SolverCard[],
  limit: number,
): SolverCard[] {
  const blended: SolverCard[] = [];
  const max = Math.max(experts.length, innovators.length);
  for (let i = 0; i < max && blended.length < limit; i += 1) {
    const expert = experts[i];
    const innovator = innovators[i];
    if (expert) blended.push(expert);
    if (innovator && blended.length < limit) blended.push(innovator);
  }
  return blended;
}

/**
 * A blended set of listed solvers (experts + innovators) for the home SolversRail.
 * ISR-safe (cookieless) — never pair with cookie reads.
 */
export async function getHomeSolvers(limit = 6): Promise<SolverCard[]> {
  const [experts, innovators] = await Promise.all([
    listedFacets('expert', limit),
    listedFacets('innovator', limit),
  ]);
  // A profile can hold both facets — show it once (expert card wins) so the rail
  // never repeats a face; the freed slot fills from the remaining innovators.
  const expertNames = new Set(experts.map((c) => c.username));
  const uniqueInnovators = innovators.filter((c) => !expertNames.has(c.username));
  return interleaveSolvers(experts, uniqueInnovators, limit);
}
