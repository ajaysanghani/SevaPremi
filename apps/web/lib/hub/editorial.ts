// Unified editorial accessor for hub pages.
// Returns curated About / Challenges copy for any hub kind + slug.
// Long-tail slugs return null — the hub shell gracefully omits the section.

import { getTagContent } from '@/lib/tag-content';
import { getLocalityContent } from '@/lib/locality-content';
import { getCategoryContent } from '@/lib/category-content';
import type { HubKind } from './registry';

export type HubEditorial = {
  description: string;
  challenges: readonly [string, string, string];
};

export function getHubEditorial(kind: HubKind, slug: string): HubEditorial | null {
  if (kind === 'tag') {
    const c = getTagContent(slug);
    if (!c) return null;
    return { description: c.description_en, challenges: c.challenges_en };
  }

  if (kind === 'locality') {
    const c = getLocalityContent(slug);
    if (!c) return null;
    return { description: c.description_en, challenges: c.challenges_en };
  }

  if (kind === 'category') {
    const c = getCategoryContent(slug);
    if (!c) return null;
    return { description: c.description_en, challenges: c.challenges_en };
  }

  return null;
}
