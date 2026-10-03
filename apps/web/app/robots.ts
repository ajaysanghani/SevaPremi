import type { MetadataRoute } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // `/*?` blocks every query-string URL. Filter/faceted params on list
        // routes (e.g. /problems?category=…&status=…&tag=…) multiply into
        // thousands of permutations that crawlers were grinding through;
        // canonical content lives at clean paths, so these need no crawl.
        disallow: ['/api/', '/admin/', '/archive/', '/*?'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
