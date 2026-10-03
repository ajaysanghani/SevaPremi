'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_LABEL, TRANSLATED_LOCALES } from '@sevapremi/i18n';
import { Link, useRouter, usePathname, routing } from '@/i18n/routing';
import type { Locale } from '@/i18n/routing';
import { DialogPortal, useInertBackground } from './dialog-shell';
import { LocationPicker } from './location-picker';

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
      className="focus:border-brand-500 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm outline-none"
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

export function SettingsSheet({
  open,
  onClose,
  signedIn,
}: {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
}) {
  const t = useTranslations();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useInertBackground(open);

  if (!open) return null;

  return (
    <DialogPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.settings.title')}
        className="fixed inset-0 z-[60] flex items-end justify-center"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute inset-0 bg-black/50"
        />
        <div className="relative max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-[rgb(var(--background))] pb-[max(env(safe-area-inset-bottom),1rem)] shadow-2xl">
          <div className="sticky top-0 flex items-center justify-between border-b border-[rgb(var(--border))] bg-[rgb(var(--background))] px-4 py-3">
            <h2 className="text-base font-semibold">{t('nav.settings.title')}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[rgb(var(--muted))]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="space-y-5 px-4 pt-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                {t('nav.settings.language')}
              </label>
              <LanguagePicker />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                {t('nav.settings.locality')}
              </p>
              <LocationPicker />
            </div>

            {!signedIn && (
              <div className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-3">
                <p className="mb-2 text-sm">{t('nav.settings.signedOutHint')}</p>
                <div className="flex gap-2">
                  <Link
                    href="/login"
                    onClick={onClose}
                    className="flex-1 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-1.5 text-center text-sm font-semibold hover:bg-[rgb(var(--muted))]"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/join"
                    onClick={onClose}
                    className="bg-brand-700 hover:bg-brand-800 flex-1 rounded-full px-3 py-1.5 text-center text-sm font-semibold text-white"
                  >
                    Join
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DialogPortal>
  );
}
