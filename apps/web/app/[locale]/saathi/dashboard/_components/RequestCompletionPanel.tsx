'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Flag } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { requestCompletionSaathiApplication } from '../../apply/actions';

type Props = {
  applicationId: string;
};

export function RequestCompletionPanel({ applicationId }: Props) {
  const t = useTranslations('saathiDashboard.requestCompletion');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [hours, setHours] = useState(0);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!Number.isInteger(hours) || hours < 0 || hours > 5000) {
      setError(t('invalidHours'));
      return;
    }
    startTransition(async () => {
      const r = await requestCompletionSaathiApplication(applicationId, hours);
      if (!r.ok) {
        setError(
          r.error === 'notEligible'
            ? t('errorNotEligible')
            : r.error === 'invalidHours'
              ? t('invalidHours')
              : t('errorGeneric'),
        );
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
      <p className="mb-1 text-sm font-semibold text-amber-900">{t('title')}</p>
      <p className="mb-3 text-sm text-amber-900/80">{t('body')}</p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          {t('cta')}
        </button>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label htmlFor="rc-hours" className="mb-1 block text-xs font-medium text-amber-900">
              {t('hoursLabel')}
            </label>
            <input
              id="rc-hours"
              type="number"
              min={0}
              max={5000}
              required
              value={hours}
              onChange={(e) => setHours(Number(e.currentTarget.value))}
              className="w-full max-w-[12rem] rounded-md border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <p className="mt-1 text-xs text-amber-900/70">{t('hoursHelp')}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Flag className="h-4 w-4" aria-hidden="true" />
              )}
              {t('confirm')}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError('');
              }}
              disabled={isPending}
              className="rounded-md border border-amber-300 bg-white px-4 py-2 text-sm text-amber-900 hover:bg-amber-100"
            >
              {t('cancel')}
            </button>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
}
