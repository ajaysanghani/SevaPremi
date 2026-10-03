'use client';

import { useLocale } from 'next-intl';
import { LOCALE_LABEL, LOCALE_ENGLISH_NAME, TRANSLATED_LOCALES } from '@sevapremi/i18n';
import { useRouter, usePathname, routing } from '@/i18n/routing';
import type { Locale } from '@/i18n/routing';

export function LocaleSwitcher() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  const translated = routing.locales.filter((l) => TRANSLATED_LOCALES.includes(l));
  const pending = routing.locales.filter((l) => !TRANSLATED_LOCALES.includes(l));

  return (
    <select
      value={locale}
      onChange={(e) => router.replace(pathname, { locale: e.target.value as Locale })}
      className="max-w-[12rem] rounded-md border border-[rgb(var(--border))] bg-transparent px-2 py-1 text-sm"
      aria-label="Change language"
    >
      <optgroup label="Available">
        {translated.map((l) => (
          <option key={l} value={l}>
            {LOCALE_LABEL[l]} — {LOCALE_ENGLISH_NAME[l]}
          </option>
        ))}
      </optgroup>
      <optgroup label="Coming soon (shown in English)">
        {pending.map((l) => (
          <option key={l} value={l}>
            {LOCALE_LABEL[l]} — {LOCALE_ENGLISH_NAME[l]}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
