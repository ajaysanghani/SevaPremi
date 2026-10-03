'use client';

import { useState, useTransition } from 'react';
import { cancelOrder } from '../actions';

export function CancelButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await cancelOrder(orderId);
            if (!res.ok) setError(res.error);
          })
        }
        className="border-danger/30 text-danger hover:bg-danger/10 min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
      >
        {pending ? 'Cancelling…' : 'Cancel order'}
      </button>
      {error ? (
        <p role="alert" className="text-danger mt-1 text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
