'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { receiveGoods } from '../actions';

export type ReceiptLine = { lineId: string; title: string; qtyPlanned: number };

export function GoodsReceiptForm({
  consignmentId,
  lines,
}: {
  consignmentId: string;
  lines: ReceiptLine[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [received, setReceived] = useState<Record<string, string>>(
    Object.fromEntries(lines.map((l) => [l.lineId, String(l.qtyPlanned)])),
  );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const payload = lines.map((l) => ({
      lineId: l.lineId,
      qtyReceived: Math.max(0, Math.floor(Number(received[l.lineId] ?? 0)) || 0),
    }));
    startTransition(async () => {
      const result = await receiveGoods({ consignmentId, lines: payload });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2">
      {lines.map((l) => (
        <div key={l.lineId} className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate text-[rgb(var(--foreground))]">{l.title}</span>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs text-[rgb(var(--muted-foreground))]">of {l.qtyPlanned}</span>
            <label className="sr-only" htmlFor={`recv-${l.lineId}`}>
              Received quantity for {l.title}
            </label>
            <input
              id={`recv-${l.lineId}`}
              type="number"
              min="0"
              value={received[l.lineId] ?? ''}
              onChange={(e) => setReceived((prev) => ({ ...prev, [l.lineId]: e.target.value }))}
              className="w-20 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-2 py-1 text-sm"
            />
          </div>
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-xs text-rose-600">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[36px] items-center justify-center rounded-md bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60"
      >
        {isPending ? 'Recording…' : 'Confirm receipt'}
      </button>
    </form>
  );
}
