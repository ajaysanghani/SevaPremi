'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TOUR_SLIDES } from './_welcome-constants';

type Props = {
  onComplete: () => void;
  onSkip: () => void;
};

export function WelcomeStep2({ onComplete, onSkip }: Props) {
  const t = useTranslations('welcome');
  const [tourSlide, setTourSlide] = useState(0);

  function advanceTourSlide() {
    if (tourSlide < TOUR_SLIDES.length - 1) {
      setTourSlide((s) => s + 1);
    } else {
      onComplete();
    }
  }

  return (
    <div className="w-full max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold text-neutral-900">{t('step2.heading')}</h1>
      <p className="mb-6 text-neutral-600">{t('step2.body')}</p>

      <div className="mb-6 flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white p-8 text-center">
        {(() => {
          const slide = TOUR_SLIDES[tourSlide]!;
          const Icon = slide.icon;
          const slideKey = slide.key;
          return (
            <>
              <div className="bg-brand-100 mb-4 rounded-full p-4">
                <Icon className="text-brand-600 h-8 w-8" />
              </div>
              <h2 className="mb-2 text-lg font-semibold text-neutral-900">
                {t(`step2.slides.${slideKey}.title` as Parameters<typeof t>[0])}
              </h2>
              <p className="max-w-sm text-sm text-neutral-600">
                {t(`step2.slides.${slideKey}.body` as Parameters<typeof t>[0])}
              </p>
            </>
          );
        })()}
      </div>

      <div className="mb-6 flex justify-center gap-2">
        {TOUR_SLIDES.map((_, i) => (
          <div
            key={i}
            className={`h-2 w-2 rounded-full transition-all ${i === tourSlide ? 'bg-brand-600 w-5' : 'bg-neutral-300'}`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {tourSlide > 0 && (
            <button
              type="button"
              onClick={() => setTourSlide((s) => s - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-600"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onSkip}
            className="text-sm text-neutral-400 underline hover:text-neutral-600"
          >
            {t('step2.skip')}
          </button>
        </div>
        <button
          type="button"
          onClick={advanceTourSlide}
          className="bg-brand-600 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white"
        >
          {t('step2.next')}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
