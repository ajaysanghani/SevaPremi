import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';

export type CircleUnit = 'sevamilan' | 'swavikas';

export type CircleFormat = {
  id: string;
  slug: string;
  unit: CircleUnit;
  name: string;
  tagline: string | null;
  description_md: string | null;
  icon: string | null;
  help_slug: string | null;
  sort_order: number;
  pricing_model: 'free' | 'pwyw' | 'fixed';
};

export type CircleFormatWithCount = CircleFormat & { chapter_count: number };

/** A chapter row as returned by the circles_for_format() RPC. */
export type FormatChapter = {
  circle_id: string;
  slug: string;
  name: string;
  description_md: string | null;
  member_count: number;
  locality_id: string;
  locality_name: string;
  locality_layer: string;
  state_slug: string | null;
  state_name: string | null;
  district_slug: string | null;
  district_name: string | null;
  distance_m: number | null;
  next_session_at: string | null;
  next_session_title: string | null;
};

const FORMAT_COLUMNS =
  'id, slug, unit, name, tagline, description_md, icon, help_slug, sort_order, pricing_model';

/**
 * Active formats for a unit (the "format wall"), with a live count of active
 * chapters per format. Cached — the catalog changes rarely.
 */
export const getCircleFormats = (unit: CircleUnit) =>
  unstable_cache(
    async (): Promise<CircleFormatWithCount[]> => {
      const supabase = createPublicClient();

      const [{ data: formats, error: fErr }, { data: circles, error: cErr }] = await Promise.all([
        supabase
          .from('circle_formats')
          .select(FORMAT_COLUMNS)
          .eq('unit', unit)
          .eq('status', 'active')
          .is('deleted_at', null)
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('local_circles')
          .select('format_id')
          .eq('is_active', true)
          .not('format_id', 'is', null),
      ]);

      if (fErr) {
        console.error('[circle-formats] getCircleFormats failed', fErr);
        return [];
      }
      if (cErr) console.error('[circle-formats] chapter-count query failed', cErr);

      const counts = new Map<string, number>();
      for (const row of (circles ?? []) as { format_id: string }[]) {
        counts.set(row.format_id, (counts.get(row.format_id) ?? 0) + 1);
      }

      return ((formats ?? []) as CircleFormat[]).map((f) => ({
        ...f,
        chapter_count: counts.get(f.id) ?? 0,
      }));
    },
    ['circle-formats', unit],
    { tags: ['circle-formats'], revalidate: 300 },
  )();

/** Single active format by slug (for the format-detail page). */
export const getFormatBySlug = (slug: string) =>
  unstable_cache(
    async (): Promise<CircleFormat | null> => {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from('circle_formats')
        .select(FORMAT_COLUMNS)
        .eq('slug', slug)
        .eq('status', 'active')
        .is('deleted_at', null)
        .maybeSingle();

      if (error) {
        console.error('[circle-formats] getFormatBySlug failed', error);
        return null;
      }
      return (data as CircleFormat | null) ?? null;
    },
    ['circle-format', slug],
    { tags: ['circle-formats'], revalidate: 300 },
  )();

/** All active format slugs for generateStaticParams. */
export const getAllFormatSlugs = unstable_cache(
  async (): Promise<{ slug: string; unit: CircleUnit }[]> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('circle_formats')
      .select('slug, unit')
      .eq('status', 'active')
      .is('deleted_at', null);
    return (data ?? []) as { slug: string; unit: CircleUnit }[];
  },
  ['circle-format-slugs'],
  { tags: ['circle-formats'], revalidate: 600 },
);

export type ChapterFilters = {
  lat?: number | null;
  lng?: number | null;
  stateSlug?: string | null;
  districtSlug?: string | null;
  radiusM?: number | null;
};

/**
 * Chapters of a format, near→far from the viewer, via the circles_for_format()
 * RPC. Not cached — the result depends on the viewer's location.
 */
export async function getChaptersForFormat(
  formatId: string,
  filters: ChapterFilters = {},
): Promise<FormatChapter[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc('circles_for_format', {
    p_format_id: formatId,
    p_lat: filters.lat ?? null,
    p_lng: filters.lng ?? null,
    p_state_slug: filters.stateSlug ?? null,
    p_district_slug: filters.districtSlug ?? null,
    p_radius_m: filters.radiusM ?? null,
  });

  if (error) {
    console.error('[circle-formats] getChaptersForFormat failed', error);
    return [];
  }
  return (data ?? []) as FormatChapter[];
}
