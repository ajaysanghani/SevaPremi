import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type LocalityPost = {
  id: string;
  slug: string;
  title: string | null;
  body: string | null;
  locality_id: string | null;
  locality_name: string | null;
  like_count: number;
  verify_count: number;
  created_at: string;
  tags: string[];
};

// Most-recent visible problems anchored to this locality_id. Returns [] on
// any DB error so the page never crashes — empty state takes over.
export async function fetchRecentPostsByLocality(
  localityId: string,
  locale: string,
  limit = 12,
): Promise<LocalityPost[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('content')
      .select(
        `id, slug, locality_id, like_count, verify_count, created_at, tags:tags_cache,
         post_i18n:content_i18n!inner(locale, title, body:body_md),
         localities ( name )`,
      )
      .eq('locality_id', localityId)
      .eq('moderation_state', 'visible')
      .eq('visibility', 'public')
      .eq('post_i18n.locale', locale)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];

    type RawRow = {
      id: string;
      slug: string;
      locality_id: string | null;
      like_count: number;
      verify_count: number;
      created_at: string;
      tags: string[] | null;
      post_i18n: Array<{ title: string; body: string }>;
      localities: { name: string } | null;
    };

    return (data as unknown as RawRow[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.post_i18n[0]?.title ?? null,
      body: r.post_i18n[0]?.body ?? null,
      locality_id: r.locality_id,
      locality_name: r.localities?.name ?? null,
      like_count: r.like_count,
      verify_count: r.verify_count,
      created_at: r.created_at,
      tags: r.tags ?? [],
    }));
  } catch {
    return [];
  }
}

export async function countPostsByLocality(localityId: string): Promise<number> {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from('content')
      .select('id', { count: 'exact', head: true })
      .eq('locality_id', localityId)
      .eq('moderation_state', 'visible')
      .eq('visibility', 'public');
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}
