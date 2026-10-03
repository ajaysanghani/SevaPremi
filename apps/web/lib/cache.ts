/**
 * Cached reference-data reads (S4).
 *
 * Categories, persona definitions and the locality list are global, slow-moving
 * lookup tables re-fetched on nearly every profile / members / edit render. Wrap
 * them in `unstable_cache` with a 1h TTL so they're fetched at most once per hour
 * per server instance instead of once per request.
 *
 * Each helper reads through `createPublicClient` (cookie-free, RLS = anon) so the
 * cached value is identical for every viewer — never cache a per-user query here.
 * Bust early with `revalidateTag(<tag>)` after an admin edit if needed.
 */
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';

const ONE_HOUR = 3600;

export type PersonaDef = { slug: string; label: string; help_slug: string | null };
export type RefOption = { id: string; label: string };

export const getCachedPersonaDefinitions = unstable_cache(
  async (appliesTo: 'individual' | 'organization'): Promise<PersonaDef[]> => {
    const client = createPublicClient();
    const { data } = await client
      .from('persona_definitions')
      .select('slug, label, help_slug')
      .eq('applies_to', appliesTo)
      .eq('is_active', true)
      .order('sort_order');
    return (data ?? []).map((d) => ({
      slug: d.slug as string,
      label: d.label as string,
      help_slug: (d.help_slug as string | null) ?? null,
    }));
  },
  ['persona-definitions'],
  { revalidate: ONE_HOUR, tags: ['persona-definitions'] },
);

export const getCachedCategoryOptions = unstable_cache(
  async (): Promise<RefOption[]> => {
    const client = createPublicClient();
    const { data } = await client.from('categories').select('id, label').order('label');
    return (data ?? []).map((c) => ({ id: c.id as string, label: c.label as string }));
  },
  ['category-options'],
  { revalidate: ONE_HOUR, tags: ['category-options'] },
);

export const getCachedLocalityOptions = unstable_cache(
  async (): Promise<RefOption[]> => {
    const client = createPublicClient();
    const { data } = await client.from('localities').select('id, name').order('name').limit(500);
    return (data ?? []).map((l) => ({ id: l.id as string, label: l.name as string }));
  },
  ['locality-options'],
  { revalidate: ONE_HOUR, tags: ['locality-options'] },
);
