'use client';

import { useState, useTransition } from 'react';
import { PackageCheck } from 'lucide-react';
import { packOrder } from '../actions';

export function PackButton({ orderId }: { orderId: string }) {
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
            const res = await packOrder(orderId);
            if (!res.ok) setError(res.error);
          })
        }
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
      >
        <PackageCheck size={14} aria-hidden="true" />
        {pending ? 'Marking…' : 'Mark packed'}
      </button>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
