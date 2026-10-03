import type { Metadata } from 'next';
import { DEFAULT_LOCALE, TRANSLATED_LOCALES } from '@sevapremi/i18n';

/**
 * The single serving host for every absolute URL the app emits — canonical
 * tags, OpenGraph `url`, JSON-LD, `sitemap.ts`, `robots.ts`.
 *
 * The bare apex (`sevapremi.com`) 307s to `www.sevapremi.com`, so `www` is the
 * host Google actually resolves a 200 from. The env var wins in every deployed
 * environment; the fallback must therefore also be `www` — pointing it at the
 * apex bakes a redirect hop into every canonical when the env var is missing.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

/**
 * Apply the next-intl `localePrefix: 'as-needed'` rule (see `i18n/routing.ts`)
 * to a root-relative path:
 *
 *   - the default locale (`en`) serves un-prefixed — a `/en/x` URL always 308s
 *     to `/x`, so a canonical must never contain `/en`
 *   - every other locale keeps its `/xx` prefix
 *
 * @param locale the active request locale
 * @param path   a root-relative path beginning with `/` (`'/'` or `''` = home)
 */
export function canonicalPath(locale: string, path: string): string {
  const clean = path === '/' ? '' : path;
  if (locale === DEFAULT_LOCALE) return clean === '' ? '/' : clean;
  return `/${locale}${clean}`;
}

/**
 * Build a full absolute URL on {@link SITE_URL} for a path, honouring the
 * as-needed locale rule. Use for OpenGraph `url` and JSON-LD, which want an
 * absolute URL rather than the root-relative form Next resolves for `canonical`.
 */
export function canonicalUrl(locale: string, path: string): string {
  return `${SITE_URL}${canonicalPath(locale, path)}`;
}

/**
 * The complete `alternates` block for a page's metadata — canonical plus the
 * hreflang `languages` map — so no route hand-writes an hreflang map again.
 *
 * `languages` advertises only locales that ship human translations
 * (`TRANSLATED_LOCALES`); `en` is emitted region-qualified as `en-IN`
 * (CLAUDE.md hard rule 4) and mirrored as `x-default`.
 */
export function alternatesFor(locale: string, path: string): Metadata['alternates'] {
  const languages: Record<string, string> = {};
  for (const l of TRANSLATED_LOCALES) {
    languages[l === 'en' ? 'en-IN' : l] = canonicalPath(l, path);
  }
  languages['x-default'] = canonicalPath(DEFAULT_LOCALE, path);

  return {
    canonical: canonicalPath(locale, path),
    languages,
  };
}
