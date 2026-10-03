'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { withdrawSaathiApplication } from '../../apply/actions';

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const t = useTranslations('saathiDashboard.withdraw');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function onClick() {
    if (!confirm(t('confirm'))) return;
    setError('');
    startTransition(async () => {
      const result = await withdrawSaathiApplication(applicationId);
      if (!result.ok) {
        setError(t('error'));
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={isPending}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t('submitting')}
          </>
        ) : (
          t('cta')
        )}
      </button>
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
