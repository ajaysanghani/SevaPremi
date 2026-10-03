'use client';

import { useState, useTransition } from 'react';
import { Plus, X } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { createConsignment } from '../actions';

type Option = { id: string; label: string };
type Line = { productId: string; qty: string };

const inputClass =
  'w-full rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm text-[rgb(var(--foreground))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500';

export function ConsignmentCreateForm({
  kendras,
  products,
}: {
  kendras: Option[];
  products: Option[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [kendraId, setKendraId] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<Line[]>([{ productId: '', qty: '' }]);

  function updateLine(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function addLine() {
    setLines((prev) => [...prev, { productId: '', qty: '' }]);
  }
  function removeLine(i: number) {
    setLines((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!kendraId) {
      setError('Pick a Kendra to deposit at.');
      return;
    }
    const payloadLines = lines
      .filter((l) => l.productId && l.qty)
      .map((l) => ({ productId: l.productId, qtyPlanned: Number(l.qty) }));
    if (payloadLines.length === 0) {
      setError('Add at least one product with a quantity.');
      return;
    }
    startTransition(async () => {
      const result = await createConsignment({ kendraId, notes, lines: payloadLines });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setKendraId('');
      setNotes('');
      setLines([{ productId: '', qty: '' }]);
      router.refresh();
    });
  }

  if (products.length === 0) {
    return (
      <p className="rounded-xl border border-[rgb(var(--border))] p-6 text-center text-sm text-[rgb(var(--muted-foreground))]">
        Add some products first — then you can deposit stock at a Kendra.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="kendraId" className="mb-1 block text-sm font-medium">
          Deposit at <span className="text-rose-600">*</span>
        </label>
        <select
          id="kendraId"
          value={kendraId}
          onChange={(e) => setKendraId(e.target.value)}
          required
          className={inputClass}
        >
          <option value="" disabled>
            Select a Kendra
          </option>
          {kendras.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Products &amp; quantities</legend>
        {lines.map((line, i) => (
          <div key={i} className="flex items-center gap-2">
            <select
              aria-label={`Product ${i + 1}`}
              value={line.productId}
              onChange={(e) => updateLine(i, { productId: e.target.value })}
              className={inputClass}
            >
              <option value="">Select a product</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              aria-label={`Quantity ${i + 1}`}
              type="number"
              min="1"
              value={line.qty}
              onChange={(e) => updateLine(i, { qty: e.target.value })}
              placeholder="Qty"
              className="w-24 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => removeLine(i)}
              aria-label={`Remove line ${i + 1}`}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addLine}
          className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline"
        >
          <Plus size={14} aria-hidden="true" /> Add another product
        </button>
      </fieldset>

      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium">
          Notes <span className="text-[rgb(var(--muted-foreground))]">(optional)</span>
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          maxLength={1000}
          className={inputClass}
          placeholder="Anything the Kendra operator should know."
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60"
      >
        {isPending ? 'Creating…' : 'Create deposit'}
      </button>
    </form>
  );
}
