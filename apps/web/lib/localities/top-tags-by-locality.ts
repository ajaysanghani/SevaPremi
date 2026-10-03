import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type LocalityTagCount = {
  slug: string;
  count: number;
};

// Aggregates tag counts from visible posts in this locality. Sample is
// capped at 1000 most-recent posts per locality — adequate for any pilot
// today and avoids unbounded scans.
const POSTS_SAMPLE = 1000;

export function aggregateTagCounts(
  rows: ReadonlyArray<{ tags: readonly string[] | null }>,
): LocalityTagCount[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const tags = row.tags ?? [];
    for (const tag of tags) {
      if (typeof tag !== 'string' || tag.length === 0) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([slug, count]) => ({ slug, count }))
    .sort((a, b) => b.count - a.count);
}

export async function fetchTopTagsByLocality(
  localityId: string,
  limit = 6,
): Promise<LocalityTagCount[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('content')
      .select('tags:tags_cache')
      .eq('locality_id', localityId)
      .eq('moderation_state', 'visible')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .limit(POSTS_SAMPLE);
    if (error || !data) return [];
    const rows = data as Array<{ tags: string[] | null }>;
    return aggregateTagCounts(rows).slice(0, limit);
  } catch {
    return [];
  }
}
