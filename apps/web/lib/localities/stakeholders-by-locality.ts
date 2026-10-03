import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type LocalityStakeholder = {
  id: string;
  slug: string;
  name: string;
  role: string;
  category: string | null;
  district: string | null;
  state: string | null;
  primary_lever: string | null;
  mandate_summary: string | null;
  website: string | null;
};

type MatchInput = {
  locality_id: string | null;
  city_slug: string;
  // Lowercased breadcrumb labels (parent → state) for fuzzy text matching
  // against `district` and `state` columns. Slice 1 best-effort.
  breadcrumb_labels: ReadonlyArray<string>;
};

// Stakeholders that operate in this locality. Three matching paths, OR'd:
//
//   1. Direct locality_id match (when P2.2 ships ancestry, this becomes the
//      primary path).
//   2. city_slug = <locality slug>.
//   3. district or state ILIKE one of the breadcrumb labels.
//
// Returns [] on any DB error.
export async function fetchStakeholdersByLocality(
  input: MatchInput,
  limit = 12,
): Promise<LocalityStakeholder[]> {
  try {
    const supabase = await createClient();
    const orParts: string[] = [`city_slug.eq.${input.city_slug}`];
    if (input.locality_id) orParts.push(`locality_id.eq.${input.locality_id}`);
    for (const label of input.breadcrumb_labels) {
      const escaped = label.replace(/[%,]/g, '');
      if (escaped.length === 0) continue;
      orParts.push(`district.ilike.%${escaped}%`);
      orParts.push(`state.ilike.%${escaped}%`);
    }
    const { data, error } = await supabase
      .from('stakeholders')
      .select(
        'id, slug, name, role, category, district, state, primary_lever, mandate_summary, website',
      )
      .or(orParts.join(','))
      .order('verified', { ascending: false })
      .order('name')
      .limit(limit);
    if (error || !data) return [];
    return data as LocalityStakeholder[];
  } catch {
    return [];
  }
}
