import { SUPPORTED_LOCALES } from '@sevapremi/i18n';

/**
 * Page language — the human language a single page is written in, independent
 * of the request locale.
 *
 * i18n is postponed (`SUPPORTED_LOCALES = ['en']`, docs/i18n-postponed.md), so a
 * Hindi page like /smart-manav is served under the `en` locale: `<html lang>`
 * stays `en` and the page marks its own root `<article lang="hi">`. This
 * registry is the one place that says which pages are not English, and which
 * English page each one translates. It drives the page's `lang`, its
 * `og:locale`, its hreflang (metadata + sitemap), the language switcher, and
 * the language of site-wide chrome that has per-language copy (the footer's
 * WhatsApp strip).
 *
 * Delete this once real locales ship.
 */
export const PAGE_LANGUAGES = ['en', 'hi', 'mr', 'gu'] as const;

export type PageLanguage = (typeof PAGE_LANGUAGES)[number];
export type TranslationLanguage = Exclude<PageLanguage, 'en'>;

export const PAGE_LANGUAGE_META = {
  en: { tag: 'en-IN', ogLocale: 'en_IN', nativeName: 'English' },
  hi: { tag: 'hi-IN', ogLocale: 'hi_IN', nativeName: 'हिंदी' },
  mr: { tag: 'mr-IN', ogLocale: 'mr_IN', nativeName: 'मराठी' },
  gu: { tag: 'gu-IN', ogLocale: 'gu_IN', nativeName: 'ગુજરાતી' },
} as const satisfies Record<PageLanguage, { tag: string; ogLocale: string; nativeName: string }>;

export type PageLanguageTag = (typeof PAGE_LANGUAGE_META)[PageLanguage]['tag'];

/**
 * One English original and its translations. Every language in
 * PAGE_LANGUAGES appears in every group. All paths are un-prefixed.
 */
export const PAGE_LANGUAGE_GROUPS = [
  {
    en: '/smart-human',
    translations: { hi: '/smart-manav', mr: '/smart-manoos', gu: '/smart-manas' },
  },
  { en: '/pledge', translations: { hi: '/pratigya', mr: '/pratidnya', gu: '/pratigna' } },
] as const satisfies readonly {
  en: string;
  translations: Record<TranslationLanguage, string>;
}[];

export type PageLanguageGroup = (typeof PAGE_LANGUAGE_GROUPS)[number];

/** Every page of a group, English first, in PAGE_LANGUAGES order. */
export function groupPages(group: PageLanguageGroup): { lang: PageLanguage; path: string }[] {
  return PAGE_LANGUAGES.map((lang) => ({
    lang,
    path: lang === 'en' ? group.en : group.translations[lang],
  }));
}

const LANGUAGE_BY_PATH: Record<string, PageLanguage> = Object.fromEntries(
  PAGE_LANGUAGE_GROUPS.flatMap((group) => groupPages(group).map((p) => [p.path, p.lang])),
);

const LOCALE_PREFIX = new RegExp(
  `^/(${(SUPPORTED_LOCALES as readonly string[]).join('|')})(?=/|$)`,
);

/** Language of the page at `pathname` (with or without a locale prefix). Defaults to `en`. */
export function pageLanguageFor(pathname: string | null | undefined): PageLanguage {
  if (!pathname) return 'en';
  const bare = pathname.replace(LOCALE_PREFIX, '').replace(/\/+$/, '') || '/';
  return LANGUAGE_BY_PATH[bare] ?? 'en';
}

/** The language group a path belongs to, if any. */
export function pageLanguageGroupFor(path: string): PageLanguageGroup | undefined {
  return PAGE_LANGUAGE_GROUPS.find((group) => groupPages(group).some((p) => p.path === path));
}

/**
 * hreflang map for a group — every language plus English as x-default. Values
 * are un-prefixed paths; callers resolve them against the site origin.
 */
export function hreflangFor(
  group: PageLanguageGroup,
): Record<PageLanguageTag | 'x-default', string> {
  const map = Object.fromEntries(
    groupPages(group).map(({ lang, path }) => [PAGE_LANGUAGE_META[lang].tag, path]),
  ) as Record<PageLanguageTag, string>;
  return { ...map, 'x-default': group.en };
}
