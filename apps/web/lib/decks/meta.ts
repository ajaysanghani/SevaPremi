import type { Metadata } from 'next';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';
import {
  PAGE_LANGUAGE_META,
  groupPages,
  hreflangFor,
  pageLanguageGroupFor,
  type PageLanguage,
  type PageLanguageTag,
} from '@/lib/page-language';
import { deckSection, type DeckPage, type PledgePage } from './schema';

/** `?ref=` values on shared links. The canonical never carries one. */
export type ShareRef = 'whatsapp' | 'copy' | 'qr' | 'pledge_invite';

/** SEO inputs for one page of a language group (deck or pledge). */
export type TranslatedPageSeo = {
  path: string;
  lang: PageLanguage;
  languageTag: PageLanguageTag;
  title: string;
  description: string;
  keywords?: string[];
  /** Root-relative 1200×630 PNG, e.g. /decks/pocket-superpower/hi/og.png */
  ogImage: string;
  ogAlt: string;
};

export const absoluteAsset = (rootRelative: string) => `${SITE_URL}${rootRelative}`;

/** The URL people share. */
export function shareUrl(path: string, ref: ShareRef): string {
  return `${canonicalUrl('en', path)}?ref=${ref}`;
}

function groupOf(path: string) {
  const group = pageLanguageGroupFor(path);
  if (!group) throw new Error(`${path} is not registered in lib/page-language.ts`);
  return group;
}

/** The pages of `path`'s group in the other languages, in registry order. */
export function otherLanguagePages(path: string) {
  return groupPages(groupOf(path)).filter((p) => p.path !== path);
}

/**
 * Metadata for a page in a language group: canonical, hand-written hreflang
 * (every language + x-default — `alternatesFor` only knows locales), og:locale
 * with every other language as alternateLocale, absolute 1200×630 OG + Twitter
 * image. Canonical and hreflang are absolute on SITE_URL so they never depend
 * on the layout's metadataBase host.
 */
export function translatedPageMetadata(page: TranslatedPageSeo, locale: string): Metadata {
  const og = absoluteAsset(page.ogImage);
  return {
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: {
      canonical: canonicalUrl(locale, page.path),
      languages: Object.fromEntries(
        Object.entries(hreflangFor(groupOf(page.path))).map(([tag, path]) => [
          tag,
          canonicalUrl(locale, path),
        ]),
      ),
    },
    openGraph: {
      title: page.title,
      description: page.description,
      url: canonicalUrl(locale, page.path),
      type: 'website',
      siteName: 'SevaPremi',
      locale: PAGE_LANGUAGE_META[page.lang].ogLocale,
      alternateLocale: otherLanguagePages(page.path).map(
        (p) => PAGE_LANGUAGE_META[p.lang].ogLocale,
      ),
      images: [{ url: og, width: 1200, height: 630, alt: page.ogAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title,
      description: page.description,
      images: [og],
    },
  };
}

export function translatedPageJsonLd(page: TranslatedPageSeo, locale: string) {
  const group = groupOf(page.path);
  const url = canonicalUrl(locale, page.path);
  const ref = (p: { lang: PageLanguage; path: string }) => ({
    '@type': 'WebPage',
    url: canonicalUrl(locale, p.path),
    inLanguage: PAGE_LANGUAGE_META[p.lang].tag,
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: page.languageTag,
    image: absoluteAsset(page.ogImage),
    isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}#website`, url: SITE_URL },
    publisher: { '@type': 'Organization', '@id': `${SITE_URL}#organization`, name: 'SevaPremi' },
    // English is the original; every other language is its translation.
    ...(page.lang === 'en'
      ? { workTranslation: otherLanguagePages(page.path).map(ref) }
      : { translationOfWork: ref({ lang: 'en', path: group.en }) }),
  };
}

/** SEO inputs for a deck page. */
export function deckSeo(deck: DeckPage): TranslatedPageSeo {
  return {
    path: deck.path,
    lang: deck.lang,
    languageTag: deck.languageTag,
    title: deck.seo.title,
    description: deck.seo.description,
    keywords: deck.seo.keywords,
    ogImage: deck.ogImage,
    ogAlt: deckSection(deck, 'title').title,
  };
}

/** SEO inputs for a pledge page. */
export function pledgeSeo(page: PledgePage): TranslatedPageSeo {
  return {
    path: page.path,
    lang: page.lang,
    languageTag: page.languageTag,
    title: page.seo.title,
    description: page.seo.description,
    keywords: page.seo.keywords,
    ogImage: page.ogImage,
    ogAlt: page.hero.title,
  };
}
