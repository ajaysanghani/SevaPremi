'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { COLLECTION_STATUSES } from '@sevapremi/validators';
import { createCollection } from '../collection-actions';

const INPUT =
  'min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function NewCollectionForm({ locale }: { locale: string }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('draft');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const effectiveSlug = slugTouched ? slug : slugify(title);

  function onCreate() {
    setError(null);
    startTransition(async () => {
      const res = await createCollection(
        {
          slug: effectiveSlug,
          title,
          description_md: description || undefined,
          status,
          position: 0,
        },
        locale,
      );
      if (res.ok) {
        router.push(`/${locale}/admin/blueprints/collections/${res.id}`);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="mt-6 rounded-2xl border border-[rgb(var(--border))] p-5">
      <h2 className="text-base font-semibold text-[rgb(var(--foreground))]">New collection</h2>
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
            value={effectiveSlug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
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
            rows={2}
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
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onCreate}
          disabled={pending || title.trim().length < 2}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {pending ? 'Creating…' : 'Create collection'}
        </button>
        {error && (
          <span className="text-xs font-medium text-red-600" role="status">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
