'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { reviewPayoutKyc } from '../actions';

export function KycReviewActions({
  accountId,
  kycStatus,
  locale,
}: {
  accountId: string;
  kycStatus: string;
  locale: string;
}) {
  const [mode, setMode] = useState<'idle' | 'activate' | 'reject'>('idle');
  const [razorpayId, setRazorpayId] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  const terminal = kycStatus === 'activated';

  function submit(decision: 'activated' | 'rejected') {
    setError('');
    startTransition(async () => {
      const result = await reviewPayoutKyc(locale, {
        account_id: accountId,
        decision,
        razorpay_account_id: decision === 'activated' ? razorpayId : undefined,
        rejection_reason: decision === 'rejected' ? reason : undefined,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMode('idle');
    });
  }

  if (terminal) {
    return <span className="text-xs text-emerald-700">Activated</span>;
  }

  if (mode === 'activate') {
    return (
      <div className="flex flex-col gap-1.5">
        <input
          type="text"
          value={razorpayId}
          onChange={(e) => setRazorpayId(e.target.value)}
          placeholder="Razorpay account id (acc_…)"
          className="min-h-[36px] w-52 rounded-md border border-[rgb(var(--border))] px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isPending || razorpayId.length < 3}
            onClick={() => submit('activated')}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {isPending && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
            Confirm activate
          </button>
          <button
            type="button"
            onClick={() => setMode('idle')}
            className="text-xs text-[rgb(var(--muted-foreground))] hover:underline"
          >
            Cancel
          </button>
        </div>
        {error && <span className="text-xs text-rose-700">{error}</span>}
      </div>
    );
  }

  if (mode === 'reject') {
    return (
      <div className="flex flex-col gap-1.5">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (min 10 chars)"
          className="min-h-[36px] w-52 rounded-md border border-[rgb(var(--border))] px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400"
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isPending || reason.trim().length < 10}
            onClick={() => submit('rejected')}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-rose-700 px-3 py-1 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-50"
          >
            {isPending && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
            Confirm reject
          </button>
          <button
            type="button"
            onClick={() => setMode('idle')}
            className="text-xs text-[rgb(var(--muted-foreground))] hover:underline"
          >
            Cancel
          </button>
        </div>
        {error && <span className="text-xs text-rose-700">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => setMode('activate')}
        className="rounded-md bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800"
      >
        Activate
      </button>
      <button
        type="button"
        onClick={() => setMode('reject')}
        className="rounded-md border border-rose-300 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
      >
        Reject
      </button>
    </div>
  );
}
