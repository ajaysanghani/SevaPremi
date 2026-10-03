import type { MetadataRoute } from 'next';
import { pageLanguageGroupFor, hreflangFor } from '@/lib/page-language';
import { LIVE_PAGES } from '@/lib/routes';
import { SITE_URL } from '@/lib/seo/canonical';

export const dynamic = 'force-static';

/** Only live, indexable pages. Default locale is un-prefixed, so paths are canonical. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return LIVE_PAGES.filter((p) => p.indexed).map((page) => {
    const group = pageLanguageGroupFor(page.path);
    const url = `${SITE_URL}${page.path === '/' ? '' : page.path}`;
    return {
      url,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: page.priority ?? 0.5,
      ...(group && {
        alternates: {
          languages: Object.fromEntries(
            Object.entries(hreflangFor(group)).map(([tag, path]) => [tag, `${SITE_URL}${path}`]),
          ),
        },
      }),
    };
  });
}
