'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { COLLECTION_STATUSES } from '@sevapremi/validators';
import { updateCollection } from '../collection-actions';

const INPUT =
  'min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]';

type Initial = {
  slug: string;
  title: string;
  description_md: string | null;
  status: string;
  position: number;
};

export function CollectionMetaForm({
  locale,
  collectionId,
  initial,
}: {
  locale: string;
  collectionId: string;
  initial: Initial;
}) {
  const [slug, setSlug] = useState(initial.slug);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description_md ?? '');
  const [status, setStatus] = useState(initial.status);
  const [position, setPosition] = useState(String(initial.position));
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  function onSave() {
    setMsg(null);
    startTransition(async () => {
      const res = await updateCollection(
        collectionId,
        {
          slug,
          title,
          description_md: description || undefined,
          status,
          position: Number(position) || 0,
        },
        locale,
      );
      setMsg(res.ok ? { ok: true, text: 'Saved' } : { ok: false, text: res.error });
      if (res.ok) router.refresh();
    });
  }

  return (
    <section
      aria-labelledby="meta-heading"
      className="mt-6 rounded-2xl border border-[rgb(var(--border))] p-5"
    >
      <h2 id="meta-heading" className="text-base font-semibold text-[rgb(var(--foreground))]">
        Details
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
            Title
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={INPUT}
            maxLength={160}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
            Slug
          </span>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className={`${INPUT} font-mono`}
            maxLength={80}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
            Description
          </span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={5000}
            className={INPUT}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
            Status
          </span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={INPUT}>
            {COLLECTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
            Position
          </span>
          <input
            type="number"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className={INPUT}
            min={0}
          />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="inline-flex min-h-[44px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
        >
          {pending ? 'Saving…' : 'Save details'}
        </button>
        {msg && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${msg.ok ? 'text-green-700' : 'text-red-600'}`}
            role="status"
          >
            {msg.ok && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            {msg.text}
          </span>
        )}
      </div>
    </section>
  );
}
