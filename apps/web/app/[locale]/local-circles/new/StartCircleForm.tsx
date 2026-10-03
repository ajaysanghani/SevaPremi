'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { startCircle } from './actions';

type FormatOption = { id: string; name: string; unit: string };

export function StartCircleForm({
  locale,
  formats,
  preselectedFormatId,
  localityId,
  localityLabel,
}: {
  locale: string;
  formats: FormatOption[];
  preselectedFormatId: string | null;
  localityId: string;
  localityLabel: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [formatId, setFormatId] = useState(preselectedFormatId ?? formats[0]?.id ?? '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 3) {
      setError('Give your circle a name (at least 3 characters).');
      return;
    }
    startTransition(async () => {
      const result = await startCircle({
        formatId,
        name: name.trim(),
        localityId,
        descriptionMd: description.trim() || undefined,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/${locale}/local-circles/${result.slug}`);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
      <div>
        <label htmlFor="format" className="text-ink mb-1 block text-sm font-medium">
          Format
        </label>
        <select
          id="format"
          value={formatId}
          onChange={(e) => setFormatId(e.target.value)}
          className="border-border bg-surface focus:ring-ring w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2"
        >
          {formats.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="name" className="text-ink mb-1 block text-sm font-medium">
          Circle name
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`e.g. ${localityLabel} Reading Circle`}
          className="border-border bg-surface focus:ring-ring w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2"
        />
      </div>

      <div>
        <label htmlFor="description" className="text-ink mb-1 block text-sm font-medium">
          What is it about? <span className="text-ink-muted font-normal">(optional)</span>
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="border-border bg-surface focus:ring-ring w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2"
        />
      </div>

      <p className="text-ink-muted text-sm">
        Location: <span className="text-ink font-semibold">{localityLabel}</span>
      </p>

      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || !formatId}
        className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] min-w-[160px] items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Starting…
          </>
        ) : (
          'Start this circle'
        )}
      </button>
    </form>
  );
}
