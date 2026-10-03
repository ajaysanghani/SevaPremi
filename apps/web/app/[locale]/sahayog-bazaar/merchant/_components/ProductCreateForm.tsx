'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { createProduct } from '../actions';

const inputClass =
  'w-full rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm text-[rgb(var(--foreground))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500';

export function ProductCreateForm({ kinds }: { kinds: { slug: string; label: string }[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState('');

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setErrorField('');
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    startTransition(async () => {
      const result = await createProduct(formData);
      if (!result.ok) {
        setError(result.error);
        setErrorField(result.field ?? '');
        return;
      }
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-medium">
          Product title <span className="text-rose-600">*</span>
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={140}
          aria-invalid={errorField === 'title'}
          className={inputClass}
          placeholder="e.g. Cold-pressed mustard oil (1L)"
        />
      </div>

      <div>
        <label htmlFor="productKindSlug" className="mb-1 block text-sm font-medium">
          Category <span className="text-rose-600">*</span>
        </label>
        <select
          id="productKindSlug"
          name="productKindSlug"
          required
          aria-invalid={errorField === 'productKindSlug'}
          className={inputClass}
          defaultValue=""
        >
          <option value="" disabled>
            Select a category
          </option>
          {kinds.map((k) => (
            <option key={k.slug} value={k.slug}>
              {k.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="price" className="mb-1 block text-sm font-medium">
            Price (₹) <span className="text-rose-600">*</span>
          </label>
          <input
            id="price"
            name="price"
            type="number"
            min="0"
            step="0.01"
            required
            aria-invalid={errorField === 'pricePaise'}
            className={inputClass}
            placeholder="260"
          />
        </div>
        <div>
          <label htmlFor="mrp" className="mb-1 block text-sm font-medium">
            MRP (₹)
          </label>
          <input
            id="mrp"
            name="mrp"
            type="number"
            min="0"
            step="0.01"
            className={inputClass}
            placeholder="optional"
          />
        </div>
        <div>
          <label htmlFor="unit" className="mb-1 block text-sm font-medium">
            Unit
          </label>
          <input
            id="unit"
            name="unit"
            type="text"
            maxLength={20}
            defaultValue="each"
            className={inputClass}
            placeholder="each / kg / litre"
          />
        </div>
      </div>

      <div>
        <label htmlFor="descriptionMd" className="mb-1 block text-sm font-medium">
          Description
        </label>
        <textarea
          id="descriptionMd"
          name="descriptionMd"
          rows={3}
          maxLength={4000}
          className={inputClass}
          placeholder="What it is, how it's made, why it's sustainable."
        />
      </div>

      <div>
        <label htmlFor="hsnCode" className="mb-1 block text-sm font-medium">
          HSN code <span className="text-[rgb(var(--muted-foreground))]">(optional)</span>
        </label>
        <input id="hsnCode" name="hsnCode" type="text" maxLength={12} className={inputClass} />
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
        {isPending ? 'Saving…' : 'Add product (draft)'}
      </button>
    </form>
  );
}
