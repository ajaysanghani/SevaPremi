'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { submitStory } from '../actions';

type Locality = { id: string; name: string };
type Category = { id: string; slug: string; label: string };

type Props = { locale: string; localities: Locality[]; categories: Category[] };

const KINDS = [
  {
    value: 'success' as const,
    label: 'We succeeded',
    description: 'The problem was resolved or significantly improved.',
    icon: CheckCircle2,
    color: 'border-emerald-400 bg-emerald-50 text-emerald-800',
    selected: 'ring-2 ring-emerald-500',
  },
  {
    value: 'interim' as const,
    label: 'Still in progress',
    description: "We've made gains but the work isn't done.",
    icon: Clock,
    color: 'border-amber-400 bg-amber-50 text-amber-800',
    selected: 'ring-2 ring-amber-500',
  },
  {
    value: 'failure' as const,
    label: 'We faced setbacks',
    description: 'It didn’t go as planned — and that’s worth sharing too.',
    icon: XCircle,
    color: 'border-gray-300 bg-gray-50 text-gray-700',
    selected: 'ring-2 ring-gray-500',
  },
];

const inputCls =
  'focus:border-brand-500 w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/30 px-4 py-3 text-sm text-[rgb(var(--foreground))] outline-none focus:ring-1';

export function StoryForm({ locale, localities, categories }: Props) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'success' | 'interim' | 'failure'>('success');
  const [bodyMd, setBodyMd] = useState('');
  const [localityId, setLocalityId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await submitStory(locale, {
        title,
        bodyMd,
        kind,
        localityId: localityId || undefined,
        categoryId: categoryId || undefined,
      });
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {/* Title */}
      <div>
        <label
          htmlFor="story-title"
          className="mb-1.5 block text-sm font-medium text-[rgb(var(--foreground))]"
        >
          Title
        </label>
        <input
          id="story-title"
          type="text"
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What's the headline of this story?"
          className={inputCls}
          autoFocus
        />
        <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">{title.length}/200</p>
      </div>

      {/* Outcome */}
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-[rgb(var(--foreground))]">
          What was the outcome?
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {KINDS.map(({ value, label, description, icon: Icon, color, selected }) => (
            <label
              key={value}
              className={[
                'flex cursor-pointer flex-col gap-1.5 rounded-xl border p-4 transition',
                kind === value
                  ? selected
                  : 'border-[rgb(var(--border))] hover:border-[rgb(var(--muted-foreground))]',
              ].join(' ')}
            >
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="sr-only"
              />
              <span
                className={`flex items-center gap-1.5 text-sm font-semibold ${color.split(' ').slice(2).join(' ')}`}
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </span>
              <span className="text-xs text-[rgb(var(--muted-foreground))]">{description}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Body */}
      <div>
        <label
          htmlFor="story-body"
          className="mb-1.5 block text-sm font-medium text-[rgb(var(--foreground))]"
        >
          Story
        </label>
        <textarea
          id="story-body"
          required
          minLength={50}
          rows={14}
          value={bodyMd}
          onChange={(e) => setBodyMd(e.target.value)}
          placeholder={`Tell the full story — what the problem was, who got involved, what worked, what didn't, and what came next.\n\nYou can use **bold**, paragraph breaks, and bullet points starting with - `}
          className={`${inputCls} resize-y leading-relaxed`}
        />
        <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
          Markdown supported: **bold**, paragraph breaks, - bullet points · Min 50 chars
        </p>
      </div>

      {/* Category */}
      {categories.length > 0 && (
        <div>
          <label
            htmlFor="story-category"
            className="mb-1.5 block text-sm font-medium text-[rgb(var(--foreground))]"
          >
            Category{' '}
            <span className="font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <select
            id="story-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={inputCls}
          >
            <option value="">— Pick a category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Locality */}
      {localities.length > 0 && (
        <div>
          <label
            htmlFor="story-locality"
            className="mb-1.5 block text-sm font-medium text-[rgb(var(--foreground))]"
          >
            Locality{' '}
            <span className="font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <select
            id="story-locality"
            value={localityId}
            onChange={(e) => setLocalityId(e.target.value)}
            className={inputCls}
          >
            <option value="">— Pick a locality</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-6 py-3 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {isPending ? 'Submitting…' : 'Submit story'}
      </button>
    </form>
  );
}
