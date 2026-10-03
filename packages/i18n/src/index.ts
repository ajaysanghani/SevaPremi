// Frozen to English-only until Phase 4 or 1k MAU — see docs/i18n-postponed.md.
export const SUPPORTED_LOCALES = ['en'] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'en';

export const LOCALE_LABEL: Record<SupportedLocale, string> = {
  en: 'English',
};

export const LOCALE_ENGLISH_NAME: Record<SupportedLocale, string> = {
  en: 'English',
};

export const RTL_LOCALES: ReadonlySet<SupportedLocale> = new Set<SupportedLocale>([]);

export function isRtl(locale: SupportedLocale): boolean {
  return RTL_LOCALES.has(locale);
}

export const TRANSLATED_LOCALES: readonly SupportedLocale[] = ['en'];

export function hasTranslations(locale: SupportedLocale): boolean {
  return TRANSLATED_LOCALES.includes(locale);
}

export async function loadMessages(_locale: SupportedLocale) {
  return (await import('../messages/en.json')).default;
}
