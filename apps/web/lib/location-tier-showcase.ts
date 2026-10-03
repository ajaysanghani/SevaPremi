import 'server-only';
import { createPublicClient } from '@/lib/supabase/server';
import {
  ARCHETYPES,
  settlementScale,
  type Archetype,
  type LocationType,
  type LocalityClassificationV1,
} from '@sevapremi/validators';

export type LocationTierCard = {
  slug: string;
  name: string;
  tierLabel: string;
  archetypeLabel: string;
  problemCount: number;
};

// One representative locality per archetype that actually has seed data —
// see packages/db/src/seed/pilot-geographies-v2.ts CLASSIFICATIONS_RAW for
// the source. 14 of the 15 archetypes are covered; `peri-urban-town` has no
// seeded locality yet and is intentionally omitted (not a silent gap — there
// is no 15th slug to add here until one is seeded).
const CURATED_SLUGS = [
  'mumbai', // metro-megacity
  'bengaluru', // it-education-metro
  'jaipur', // heritage-trade-city
  'guwahati', // gateway-metro
  'tiruvannamalai', // temple-town
  'dharamshala', // hill-station-town
  'kohima', // hill-capital-city
  'bir', // adventure-tourism-village
  'auroville', // intentional-township
  'khonoma', // tribal-heritage-village
  'sidhbari', // himalayan-farm-village
  'patdi', // salt-pan-settlement
  'koramangala', // metro-suburb
  'billing', // remote-hamlet (displayed as "Small Village" / "Remote Village")
] as const;

type PublicClient = ReturnType<typeof createPublicClient>;

async function countVisibleProblems(supabase: PublicClient, localityId: string): Promise<number> {
  const { count, error } = await supabase
    .from('content')
    .select('id', { count: 'exact', head: true })
    .eq('locality_id', localityId)
    .eq('type', 'problem')
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null);
  if (error) return 0;
  return count ?? 0;
}

export async function getLocationTierShowcase(): Promise<LocationTierCard[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('localities')
      .select('id, slug, name, layer, archetype, metadata')
      .in('slug', [...CURATED_SLUGS]);
    if (error || !data) return [];

    const bySlug = new Map((data as any[]).map((row) => [row.slug as string, row]));

    const cards = await Promise.all(
      CURATED_SLUGS.map(async (slug): Promise<LocationTierCard | null> => {
        const row = bySlug.get(slug);
        if (!row) return null;

        const archetype = row.archetype as Archetype | null;
        if (!archetype || !(archetype in ARCHETYPES)) return null;

        const classification = (
          row.metadata as { classification?: LocalityClassificationV1 } | null
        )?.classification;

        const problemCount = await countVisibleProblems(supabase, row.id as string);

        return {
          slug: row.slug as string,
          name: row.name as string,
          tierLabel: settlementScale(row.layer as LocationType, classification?.population_band),
          archetypeLabel: ARCHETYPES[archetype].label,
          problemCount,
        };
      }),
    );

    return cards.filter((c): c is LocationTierCard => c !== null);
  } catch (err) {
    console.error('[location-tier-showcase] fetch failed', err);
    return [];
  }
}
