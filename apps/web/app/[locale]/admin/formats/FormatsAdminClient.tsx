'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createFormat, setFormatStatus } from './actions';

export type AdminFormatRow = {
  id: string;
  unit: string;
  slug: string;
  name: string;
  tagline: string | null;
  status: string;
  sort_order: number;
  chapter_count: number;
};

const STATUS_TONE: Record<string, string> = {
  active: 'bg-success/10 text-success',
  draft: 'bg-amber-100 text-amber-800',
  archived: 'bg-gray-100 text-gray-600',
};

export function FormatsAdminClient({ rows, locale }: { rows: AdminFormatRow[]; locale: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  // create form state
  const [unit, setUnit] = useState<'sevamilan' | 'swavikas'>('sevamilan');
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [icon, setIcon] = useState('');

  function refresh() {
    router.refresh();
  }

  function onStatus(id: string, status: 'draft' | 'active' | 'archived') {
    setError('');
    startTransition(async () => {
      const r = await setFormatStatus({ id, status });
      if (!r.ok) setError(r.error);
      else refresh();
    });
  }

  function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      const r = await createFormat({
        unit,
        slug,
        name,
        tagline: tagline || undefined,
        icon: icon || undefined,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setSlug('');
      setName('');
      setTagline('');
      setIcon('');
      refresh();
    });
  }

  const byUnit = (u: string) => rows.filter((r) => r.unit === u);

  return (
    <div className="mt-8 space-y-10">
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}

      {(['sevamilan', 'swavikas'] as const).map((u) => (
        <section key={u}>
          <h2 className="font-display text-ink text-lg font-semibold capitalize">{u}</h2>
          <div className="mt-3 overflow-x-auto rounded-xl ring-1 ring-black/5">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-sunken text-ink-muted text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2 font-semibold">Name</th>
                  <th className="px-4 py-2 font-semibold">Slug</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 font-semibold">Chapters</th>
                  <th className="px-4 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {byUnit(u).map((r) => (
                  <tr key={r.id} className="border-t border-black/5">
                    <td className="text-ink px-4 py-2 font-medium">{r.name}</td>
                    <td className="text-ink-muted px-4 py-2">{r.slug}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          STATUS_TONE[r.status] ?? 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="text-ink-muted px-4 py-2">{r.chapter_count}</td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap gap-2">
                        {r.status !== 'active' ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => onStatus(r.id, 'active')}
                            className="text-brand-700 text-xs font-semibold hover:underline disabled:opacity-50"
                          >
                            Activate
                          </button>
                        ) : null}
                        {r.status !== 'draft' ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => onStatus(r.id, 'draft')}
                            className="text-ink-muted text-xs font-semibold hover:underline disabled:opacity-50"
                          >
                            Draft
                          </button>
                        ) : null}
                        {r.status !== 'archived' ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => onStatus(r.id, 'archived')}
                            className="text-danger text-xs font-semibold hover:underline disabled:opacity-50"
                          >
                            Archive
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
                {byUnit(u).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-ink-muted px-4 py-4 text-center">
                      No {u} formats yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section>
        <h2 className="font-display text-ink text-lg font-semibold">New format</h2>
        <form onSubmit={onCreate} noValidate className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="text-ink-muted mb-1 block font-medium">Unit</span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'sevamilan' | 'swavikas')}
              className="border-border bg-surface w-full rounded-md border px-3 py-2"
            >
              <option value="sevamilan">sevamilan</option>
              <option value="swavikas">swavikas</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="text-ink-muted mb-1 block font-medium">Slug</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="reading-circle"
              className="border-border bg-surface w-full rounded-md border px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="text-ink-muted mb-1 block font-medium">Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Reading Circle"
              className="border-border bg-surface w-full rounded-md border px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="text-ink-muted mb-1 block font-medium">Icon (lucide slug)</span>
            <input
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="book-open"
              className="border-border bg-surface w-full rounded-md border px-3 py-2"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="text-ink-muted mb-1 block font-medium">Tagline</span>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="border-border bg-surface w-full rounded-md border px-3 py-2"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isPending || !slug || !name}
              className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              Create format
            </button>
          </div>
        </form>
        <p className="text-ink-muted mt-2 text-xs">
          Locale: {locale}. New formats are created active.
        </p>
      </section>
    </div>
  );
}
