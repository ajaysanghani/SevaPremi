'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { reviewMerchant } from '../actions';

type Next = 'under_review' | 'approved' | 'suspended' | 'rejected';

const BTN =
  'inline-flex min-h-[36px] items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

export function MerchantReviewActions({
  merchantId,
  status,
}: {
  merchantId: string;
  status: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function act(next: Next) {
    setError('');
    startTransition(async () => {
      const result = await reviewMerchant({ merchantId, status: next, reason: '' });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {(status === 'submitted' || status === 'under_review') && (
        <>
          <button
            type="button"
            disabled={isPending}
            onClick={() => act('approved')}
            className={`${BTN} bg-emerald-700 text-white outline-emerald-400 hover:bg-emerald-800`}
          >
            Approve
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => act('rejected')}
            className={`${BTN} bg-rose-600 text-white outline-rose-400 hover:bg-rose-700`}
          >
            Reject
          </button>
        </>
      )}
      {status === 'submitted' && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => act('under_review')}
          className={`${BTN} border border-[rgb(var(--border))] text-[rgb(var(--foreground))] outline-emerald-400 hover:bg-[rgb(var(--muted))]`}
        >
          Start review
        </button>
      )}
      {status === 'approved' && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => act('suspended')}
          className={`${BTN} bg-amber-600 text-white outline-amber-400 hover:bg-amber-700`}
        >
          Suspend
        </button>
      )}
      {(status === 'suspended' || status === 'rejected') && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => act('approved')}
          className={`${BTN} bg-emerald-700 text-white outline-emerald-400 hover:bg-emerald-800`}
        >
          Re-approve
        </button>
      )}
      {error ? (
        <span role="alert" className="text-xs text-rose-600">
          {error}
        </span>
      ) : null}
    </div>
  );
}
