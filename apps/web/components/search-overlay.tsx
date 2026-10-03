'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DialogPortal, useInertBackground } from './dialog-shell';
import { useRouter } from '@/i18n/routing';

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations();
  const router = useRouter();
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useInertBackground(open);

  if (!open) return null;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (!trimmed) return;
    router.push(`/problems?q=${encodeURIComponent(trimmed)}`);
    onClose();
  }

  return (
    <DialogPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search SevaPremi"
        className="fixed inset-0 z-[60] bg-[rgb(var(--background))]"
      >
        <div className="mx-auto flex h-full max-w-3xl flex-col">
          <div className="flex items-center gap-2 border-b border-[rgb(var(--border))] px-3 py-3">
            <button
              type="button"
              onClick={onClose}
              aria-label={t('nav.search.close')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-[rgb(var(--muted))]"
            >
              <X size={20} />
            </button>
            <form onSubmit={onSubmit} className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted-foreground))]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('nav.search.placeholder')}
                className="focus:border-brand-500 w-full rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--muted))] py-2 pl-9 pr-3 text-sm outline-none focus:bg-[rgb(var(--background))]"
              />
            </form>
            <button
              type="submit"
              form="search-form"
              onClick={onSubmit}
              className="bg-brand-700 hover:bg-brand-800 rounded-full px-4 py-2 text-sm font-semibold text-white"
            >
              {t('nav.search.submit')}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 text-sm text-[rgb(var(--muted-foreground))]">
            <p>{t('nav.search.placeholder')}</p>
          </div>
        </div>
      </div>
    </DialogPortal>
  );
}
