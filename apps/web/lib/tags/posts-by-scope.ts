import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { TagHubScope, TagHubView } from '@sevapremi/validators';
import type { LocalityRow, ViewerLocation } from './scope';
import { ancestorOfType, localitiesInZone, localitiesWithinRadiusKm } from './scope';

const NEARBY_RADIUS_KM = 5;

export type ScopedPost = {
  id: string;
  slug: string;
  title: string | null;
  body: string | null;
  locality_id: string | null;
  locality_name: string | null;
  like_count: number;
  verify_count: number;
  created_at: string;
};

type ScopeResolution =
  | { kind: 'all' }
  | { kind: 'ids'; ids: string[] }
  | { kind: 'empty'; reason: 'no-viewer-locality' | 'no-radius' };

async function loadLocalitySupportRows(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase
    .from('localities')
    .select('id, name, type, parent_id, lat, lng')
    .limit(2000);
  return (
    (data ?? []) as Array<
      Omit<LocalityRow, 'lat' | 'lng'> & {
        lat: number | string | null;
        lng: number | string | null;
      }
    >
  ).map(
    (r): LocalityRow => ({
      id: r.id,
      name: r.name,
      type: r.type,
      parent_id: r.parent_id,
      lat: r.lat == null ? null : Number(r.lat),
      lng: r.lng == null ? null : Number(r.lng),
    }),
  );
}

async function resolveScope(
  scope: TagHubScope,
  view: TagHubView,
  viewer: ViewerLocation,
): Promise<ScopeResolution> {
  if (scope === 'pan-india' && view === 'state') return { kind: 'all' };

  const supabase = await createClient();
  const rows = await loadLocalitySupportRows(supabase);

  if (scope === 'cluster' && view === 'my-area') {
    if (viewer.lat == null || viewer.lng == null) return { kind: 'empty', reason: 'no-radius' };
    const ids = localitiesWithinRadiusKm(
      { lat: viewer.lat, lng: viewer.lng },
      NEARBY_RADIUS_KM,
      rows,
    );
    return { kind: 'ids', ids };
  }

  if (scope === 'cluster' && view === 'locality') {
    if (!viewer.primary_locality_id) return { kind: 'empty', reason: 'no-viewer-locality' };
    return { kind: 'ids', ids: [viewer.primary_locality_id] };
  }

  if (scope === 'district' && view === 'city') {
    if (!viewer.primary_locality_id) return { kind: 'empty', reason: 'no-viewer-locality' };
    const city = ancestorOfType(viewer.primary_locality_id, 'city', rows);
    return city ? { kind: 'ids', ids: [city.id] } : { kind: 'empty', reason: 'no-viewer-locality' };
  }

  if (scope === 'district' && view === 'region') {
    if (!viewer.primary_locality_id) return { kind: 'empty', reason: 'no-viewer-locality' };
    const district = ancestorOfType(viewer.primary_locality_id, 'district', rows);
    if (!district) return { kind: 'empty', reason: 'no-viewer-locality' };
    const ids = rows
      .filter((r) => r.parent_id === district.id || r.id === district.id)
      .map((r) => r.id);
    return { kind: 'ids', ids };
  }

  if (scope === 'pan-india' && view === 'zone') {
    return { kind: 'all' };
  }

  return { kind: 'all' };
}

export async function countTaggedPostsByScope(
  slug: string,
  scope: TagHubScope,
  view: TagHubView,
  viewer: ViewerLocation,
): Promise<number> {
  const supabase = await createClient();
  const resolution = await resolveScope(scope, view, viewer);
  if (resolution.kind === 'empty') return 0;

  let query = supabase
    .from('content')
    .select('id', { count: 'exact', head: true })
    .contains('tags_cache', [slug])
    .eq('moderation_state', 'visible')
    .eq('visibility', 'public');

  if (resolution.kind === 'ids') {
    if (resolution.ids.length === 0) return 0;
    query = query.in('locality_id', resolution.ids);
  }

  const { count, error } = await query;
  if (error) return 0;
  return count ?? 0;
}

export async function fetchTaggedPostsByScope(
  slug: string,
  scope: TagHubScope,
  view: TagHubView,
  viewer: ViewerLocation,
  locale: string,
  limit = 6,
): Promise<ScopedPost[]> {
  const supabase = await createClient();
  const resolution = await resolveScope(scope, view, viewer);
  if (resolution.kind === 'empty') return [];

  let query = supabase
    .from('content')
    .select(
      `id, slug, locality_id, like_count, verify_count, created_at,
       post_i18n:content_i18n!inner(locale, title, body:body_md),
       localities ( name )`,
    )
    .contains('tags_cache', [slug])
    .eq('moderation_state', 'visible')
    .eq('visibility', 'public')
    .eq('post_i18n.locale', locale)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (resolution.kind === 'ids') {
    if (resolution.ids.length === 0) return [];
    query = query.in('locality_id', resolution.ids);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  type RawRow = {
    id: string;
    slug: string;
    locality_id: string | null;
    like_count: number;
    verify_count: number;
    created_at: string;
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
  }));
}
