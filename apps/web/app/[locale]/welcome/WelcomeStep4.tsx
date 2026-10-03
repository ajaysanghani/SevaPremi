'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, Loader2 } from 'lucide-react';

type Props = {
  isPending: boolean;
  error: string | null;
  onSave: () => void;
};

export function WelcomeStep4({ isPending, error, onSave }: Props) {
  const t = useTranslations('welcome');

  return (
    <div className="w-full max-w-lg text-center">
      <div className="mb-6 flex justify-center">
        <div className="rounded-full bg-green-100 p-5">
          <CheckCircle2 className="h-10 w-10 text-green-600" />
        </div>
      </div>
      <h1 className="mb-2 text-2xl font-bold text-neutral-900">{t('step4.heading')}</h1>
      <p className="mb-8 text-neutral-600">{t('step4.body')}</p>
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button
        type="button"
        disabled={isPending}
        onClick={onSave}
        className="bg-brand-600 inline-flex items-center gap-2 rounded-lg px-8 py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('step4.saving')}
          </>
        ) : (
          t('step4.cta')
        )}
      </button>
    </div>
  );
}
