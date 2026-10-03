import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';

export type PublicMission = {
  id: string;
  slug: string;
  name: string;
  description_md: string | null;
  scope_layer: string | null;
  initiator_kind: string | null;
  status: string;
  locality_id: string | null;
  category_id: string | null;
  circle_count: number;
  member_count: number;
  follower_count: number;
  tags_cache: string[];
  created_at: string;
  isFundingOpen: boolean;
};

export type MissionFilters = {
  scopeLayer?: string;
  initiatorKind?: string;
  sectorTag?: string;
  status?: string;
  categoryId?: string;
  fundingOpen?: boolean;
};

// Cache key includes filters so each unique filter combo is a separate entry.
export const getPublicMissions = unstable_cache(
  async (filters: MissionFilters = {}): Promise<PublicMission[]> => {
    const supabase = createPublicClient();

    // If funding-open filter is active, first resolve qualifying mission IDs.
    let fundedIds: string[] | null = null;
    if (filters.fundingOpen) {
      const { data: endorsements } = await supabase
        .from('endorsements')
        .select('entity_id')
        .eq('entity_type', 'mission')
        .eq('kind', 'fund_committed')
        .is('revoked_at', null);
      fundedIds = (endorsements ?? []).map((e) => (e as { entity_id: string }).entity_id);
      // No funded missions means empty result — short-circuit.
      if (fundedIds.length === 0) return [];
    }

    let query = supabase
      .from('missions')
      .select(
        'id, slug, name, description_md, scope_layer, initiator_kind, status, locality_id, category_id, circle_count, member_count, follower_count, tags_cache, created_at',
      )
      .eq('visibility', 'public')
      .neq('status', 'draft')
      .is('deleted_at', null);

    if (filters.scopeLayer) query = query.eq('scope_layer', filters.scopeLayer);
    if (filters.initiatorKind) query = query.eq('initiator_kind', filters.initiatorKind);
    if (filters.status) query = query.eq('status', filters.status);
    if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
    // sector:* tag facet — missions whose tags_cache contains the tag slug
    if (filters.sectorTag) query = query.contains('tags_cache', [filters.sectorTag]);
    // funding-open filter — restrict to missions with fund_committed endorsements
    if (fundedIds !== null) query = query.in('id', fundedIds);

    const { data } = await query.order('created_at', { ascending: false }).limit(50);
    const missions = (data ?? []) as Omit<PublicMission, 'isFundingOpen'>[];

    if (missions.length === 0) return [];

    // Attach isFundingOpen badge to each mission in the result set.
    const missionIds = missions.map((m) => m.id);
    const { data: fundedRows } = await supabase
      .from('endorsements')
      .select('entity_id')
      .eq('entity_type', 'mission')
      .eq('kind', 'fund_committed')
      .is('revoked_at', null)
      .in('entity_id', missionIds);

    const fundedSet = new Set(
      (fundedRows ?? []).map((e) => (e as { entity_id: string }).entity_id),
    );

    return missions.map((m) => ({ ...m, isFundingOpen: fundedSet.has(m.id) }));
  },
  ['public-missions'],
  { tags: ['missions-list'], revalidate: 60 },
);
