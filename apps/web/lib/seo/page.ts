import type { Metadata } from 'next';
import { alternatesFor, canonicalUrl } from '@/lib/seo/canonical';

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
    },
    twitter: { card: 'summary_large_image', title: ogTitle, description: ogDescription },
  };
}
