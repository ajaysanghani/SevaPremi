'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_LABEL, TRANSLATED_LOCALES } from '@sevapremi/i18n';
import { useRouter, usePathname, routing } from '@/i18n/routing';
import type { Locale } from '@/i18n/routing';
import { LocationPicker } from '@/components/location-picker';
import { useTheme, type Theme } from '@/components/theme-provider';

/**
 * Inline settings panel rendered on /dashboard/settings. Mirrors the
 * mobile settings sheet — language, locality, theme — but lives in
 * the dashboard surface so signed-in users have a stable place to
 * manage their account preferences.
 */
export function DashboardSettingsPanel() {
  const t = useTranslations();
  return (
    <div className="space-y-6">
      <section>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
          {t('nav.settings.language')}
        </label>
        <LanguagePicker />
      </section>

      <section>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
          {t('nav.settings.locality')}
        </p>
        <LocationPicker />
      </section>

      <section>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
          {t('nav.settings.theme')}
        </p>
        <ThemeSegment />
      </section>
    </div>
  );
}

function LanguagePicker() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const translated = routing.locales.filter((l) => TRANSLATED_LOCALES.includes(l));
  const t = useTranslations();
  return (
    <select
      value={locale}
      onChange={(e) => router.replace(pathname, { locale: e.target.value as Locale })}
      className="focus:border-brand-500 w-full max-w-sm rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm outline-none"
      aria-label={t('nav.settings.language')}
    >
      {translated.map((l) => (
        <option key={l} value={l}>
          {LOCALE_LABEL[l]}
        </option>
      ))}
    </select>
  );
}

function ThemeSegment() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations();
  const opts: { value: Theme; labelKey: string; icon: typeof Sun }[] = [
    { value: 'light', labelKey: 'nav.settings.themeLight', icon: Sun },
    { value: 'dark', labelKey: 'nav.settings.themeDark', icon: Moon },
    { value: 'system', labelKey: 'nav.settings.themeSystem', icon: Monitor },
  ];
  return (
    <div
      role="radiogroup"
      aria-label={t('nav.settings.theme')}
      className="flex w-full max-w-sm overflow-hidden rounded-lg border border-[rgb(var(--border))]"
    >
      {opts.map((opt) => {
        const active = theme === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(opt.value)}
            className={[
              'flex flex-1 items-center justify-center gap-1.5 py-2 text-sm transition-colors',
              active
                ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 font-semibold'
                : 'text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]',
            ].join(' ')}
          >
            <Icon size={14} aria-hidden="true" />
            {t(opt.labelKey)}
          </button>
        );
      })}
    </div>
  );
}
