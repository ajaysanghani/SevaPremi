import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type ResolvedLocality = {
  id: string;
  name: string;
  slug: string;
  layer: string;
  parent_id: string | null;
  // P4.1.1: metadata.classification + archetype — see
  // packages/validators/src/location-classification.ts. `metadata` is
  // `unknown` here (raw jsonb); parse before use.
  metadata: unknown;
  archetype: string | null;
};

// Best-effort lookup: editorial slugs are not guaranteed to have a row in
// `localities` yet (P2.2 will widen seeding). Returns null when the row is
// missing, doesn't exist, or the DB call fails — callers must degrade
// gracefully and render a "no posts yet" state.
export async function resolveLocalityBySlug(slug: string): Promise<ResolvedLocality | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('localities')
      .select('id, name, slug, layer, parent_id, metadata, archetype')
      .eq('slug', slug)
      .maybeSingle();
    if (error || !data) return null;
    return data as ResolvedLocality;
  } catch {
    return null;
  }
}
