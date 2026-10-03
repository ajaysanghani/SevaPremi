'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, MapPin, Search, X } from 'lucide-react';
import type { LocalityOption } from './_welcome-constants';

type LocalityItem = { id: string; label: string };

type Props = {
  pilotLocalities: LocalityOption[];
  selectedLocality: LocalityItem | null;
  onSelectLocality: (loc: LocalityItem | null) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
};

export function WelcomeStep3({
  pilotLocalities,
  selectedLocality,
  onSelectLocality,
  onNext,
  onBack,
  onSkip,
}: Props) {
  const t = useTranslations('welcome');
  const [localityQuery, setLocalityQuery] = useState('');
  const [localityResults, setLocalityResults] = useState<LocalityItem[]>([]);
  const localityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleLocalityQueryChange(q: string) {
    setLocalityQuery(q);
    if (localityTimerRef.current) clearTimeout(localityTimerRef.current);
    onSelectLocality(null);
    if (q.trim().length < 2) {
      setLocalityResults([]);
      return;
    }
    localityTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/localities/search?q=${encodeURIComponent(q.trim())}&limit=15`,
        );
        if (!res.ok) return;
        const data: { localities: LocalityItem[] } = await res.json();
        setLocalityResults(data.localities ?? []);
      } catch {
        // ignore search errors
      }
    }, 300);
  }

  const shownLocalities =
    localityQuery.trim().length >= 2
      ? localityResults
      : pilotLocalities.map((l) => ({ id: l.id, label: l.label }));

  return (
    <div className="w-full max-w-2xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700"
      >
        <ChevronLeft className="h-4 w-4" />
        {t('step3.back')}
      </button>
      <h1 className="mb-2 text-2xl font-bold text-neutral-900">{t('step3.heading')}</h1>
      <p className="mb-4 text-neutral-600">{t('step3.body')}</p>

      <div className="relative mb-3">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
          aria-hidden="true"
        />
        <input
          type="search"
          placeholder="Search your city or village…"
          value={localityQuery}
          onChange={(e) => handleLocalityQueryChange(e.target.value)}
          className="w-full rounded-lg border border-neutral-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-neutral-400 focus:ring-1 focus:ring-neutral-300"
        />
      </div>

      {selectedLocality && (
        <div className="border-brand-200 bg-brand-50 text-brand-800 mb-3 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium">
          <MapPin size={14} aria-hidden="true" />
          {selectedLocality.label}
          <button
            type="button"
            onClick={() => onSelectLocality(null)}
            aria-label="Clear selection"
            className="hover:bg-brand-100 ml-auto rounded-full p-0.5"
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shownLocalities.map((loc) => {
          const pilotRegion =
            localityQuery.trim().length < 2
              ? (pilotLocalities.find((p) => p.id === loc.id)?.region ?? '')
              : '';
          const isSelected = selectedLocality?.id === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              onClick={() => onSelectLocality(isSelected ? null : { id: loc.id, label: loc.label })}
              className={[
                'flex flex-col items-start gap-1 rounded-xl border-2 p-4 text-left transition-all',
                isSelected
                  ? 'border-brand-600 bg-brand-50'
                  : 'border-neutral-200 bg-white hover:border-neutral-300',
              ].join(' ')}
            >
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span className="text-sm font-medium text-neutral-800">{loc.label}</span>
              </div>
              {pilotRegion && <span className="text-xs text-neutral-400">{pilotRegion}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onSkip}
          className="text-sm text-neutral-400 underline hover:text-neutral-600"
        >
          {t('step3.skip')}
        </button>
        <button
          type="button"
          onClick={onNext}
          className="bg-brand-600 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white"
        >
          {t('step3.next')}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
