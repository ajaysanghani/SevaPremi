'use client';

import { useMemo, useState, useTransition } from 'react';
import { Plus, X } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { addInterest, removeInterest } from '../actions';

type Item = { id: string; label: string };
type EntityType = 'locality' | 'category' | 'swavikas_track' | 'tag';

type Props = {
  title: string;
  entityType: EntityType;
  items: Item[];
  /** Selectable options (the full set); already-followed ones are filtered out. */
  options: Item[];
  isOwner: boolean;
  emptyHint: string;
};

export function InterestSection({ title, entityType, items, options, isOwner, emptyHint }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectId, setSelectId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const followed = useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const addable = useMemo(() => options.filter((o) => !followed.has(o.id)), [options, followed]);

  function handleAdd() {
    if (!selectId) return;
    startTransition(async () => {
      setError(null);
      const res = await addInterest({ entityType, entityId: selectId });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSelectId('');
      router.refresh();
    });
  }

  function handleRemove(id: string) {
    startTransition(async () => {
      setError(null);
      const res = await removeInterest({ entityType, entityId: id });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section aria-labelledby={`interest-${entityType}`}>
      <h3 id={`interest-${entityType}`} className="text-ink-muted mb-3 text-sm font-semibold">
        {title}
      </h3>

      {items.length === 0 ? (
        <p className="text-ink-muted text-sm">{emptyHint}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="bg-surface-sunken text-ink inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium"
            >
              {item.label}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  disabled={isPending}
                  aria-label={`Remove ${item.label}`}
                  className="text-ink-muted hover:bg-surface hover:text-ink -mr-1 rounded-full p-0.5 disabled:opacity-50"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {isOwner && addable.length > 0 && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={selectId}
            onChange={(e) => setSelectId(e.target.value)}
            disabled={isPending}
            aria-label={`Add to ${title}`}
            className="border-border bg-surface text-ink focus-visible:outline-ring min-h-[44px] rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2 sm:max-w-xs"
          >
            <option value="">Add…</option>
            {addable.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAdd}
            disabled={isPending || !selectId}
            className="border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={14} aria-hidden="true" /> Add
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
