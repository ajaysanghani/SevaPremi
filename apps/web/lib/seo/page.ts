import type { Metadata } from 'next';
import { alternatesFor, canonicalUrl } from '@/lib/seo/canonical';

/** Branded root card. A page-level `openGraph` replaces the layout's, so each one re-adds this. */
export const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630 };

/** Standard metadata for a single-language public page: canonical, OG and Twitter card. */
export function pageMetadata(args: {
  locale: string;
  path: string;
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  keywords?: string[];
}): Metadata {
  const { locale, path, title, description } = args;
  const ogTitle = args.ogTitle ?? title;
  const ogDescription = args.ogDescription ?? description;
  return {
    title,
    description,
    keywords: args.keywords,
    alternates: alternatesFor(locale, path),
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl(locale, path),
      type: 'website',
      locale: 'en_IN',
      images: [{ ...DEFAULT_OG_IMAGE, alt: ogTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}
