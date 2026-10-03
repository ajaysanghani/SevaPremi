'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { moderateProduct, setProductBadge } from '../actions';

const BTN =
  'inline-flex min-h-[36px] items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

export function ProductModerateActions({
  productId,
  status,
  authenticCircular,
}: {
  productId: string;
  status: string;
  authenticCircular: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function moderate(next: 'active' | 'rejected' | 'archived') {
    setError('');
    startTransition(async () => {
      const result = await moderateProduct({ productId, status: next, reason: '' });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function toggleBadge(granted: boolean) {
    setError('');
    startTransition(async () => {
      const result = await setProductBadge({ productId, granted });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'pending_review' && (
        <>
          <button
            type="button"
            disabled={isPending}
            onClick={() => moderate('active')}
            className={`${BTN} bg-emerald-700 text-white outline-emerald-400 hover:bg-emerald-800`}
          >
            Approve
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => moderate('rejected')}
            className={`${BTN} bg-rose-600 text-white outline-rose-400 hover:bg-rose-700`}
          >
            Reject
          </button>
        </>
      )}
      {status === 'active' && (
        <>
          <button
            type="button"
            disabled={isPending}
            onClick={() => toggleBadge(!authenticCircular)}
            className={`${BTN} border border-emerald-300 text-emerald-800 outline-emerald-400 hover:bg-emerald-50`}
          >
            {authenticCircular ? 'Revoke badge' : 'Grant badge'}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => moderate('archived')}
            className={`${BTN} border border-[rgb(var(--border))] text-[rgb(var(--foreground))] outline-amber-400 hover:bg-[rgb(var(--muted))]`}
          >
            Archive
          </button>
        </>
      )}
      {(status === 'rejected' || status === 'archived') && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => moderate('active')}
          className={`${BTN} bg-emerald-700 text-white outline-emerald-400 hover:bg-emerald-800`}
        >
          Make active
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
