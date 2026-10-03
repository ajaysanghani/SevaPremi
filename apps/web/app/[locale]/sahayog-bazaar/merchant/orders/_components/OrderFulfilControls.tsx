'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { PackageCheck, Truck } from 'lucide-react';
import { Button } from '@sevapremi/ui';
import { dispatchOrder, markDelivered } from '../actions';

// Per-order fulfilment controls on the merchant/ops orders console: dispatch a
// confirmed order (with a tracking ref) or mark a dispatched one delivered.
export function OrderFulfilControls({
  orderId,
  status,
  trackingRef,
}: {
  orderId: string;
  status: string;
  trackingRef: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tracking, setTracking] = useState('');
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  if (status === 'confirmed') {
    return (
      <div className="mt-3 space-y-2">
        <label htmlFor={`track-${orderId}`} className="text-ink-muted text-xs font-medium">
          Tracking / AWB (optional)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={`track-${orderId}`}
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            placeholder="Courier tracking number"
            className="border-border bg-surface text-ink min-h-[44px] flex-1 rounded-lg border px-3 py-2 text-sm"
          />
          <Button
            size="sm"
            disabled={pending}
            onClick={() => run(() => dispatchOrder(orderId, tracking))}
          >
            <Truck size={16} aria-hidden="true" />
            {pending ? 'Saving…' : 'Mark dispatched'}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-danger text-xs">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  if (status === 'dispatched') {
    return (
      <div className="mt-3 space-y-2">
        {trackingRef ? (
          <p className="text-ink-muted text-xs">
            Tracking: <span className="text-ink font-medium">{trackingRef}</span>
          </p>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => markDelivered(orderId))}
        >
          <PackageCheck size={16} aria-hidden="true" />
          {pending ? 'Saving…' : 'Mark delivered'}
        </Button>
        {error ? (
          <p role="alert" className="text-danger text-xs">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return null;
}
