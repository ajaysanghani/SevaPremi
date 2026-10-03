'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { submitMerchantApplication } from '../actions';

const inputClass =
  'w-full rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm text-[rgb(var(--foreground))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500';

export function MerchantApplyForm() {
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
      const result = await submitMerchantApplication(formData);
      if (!result.ok) {
        setError(result.error);
        setErrorField(result.field ?? '');
        return;
      }
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="displayName" className="mb-1 block text-sm font-medium">
          Shop / producer name <span className="text-rose-600">*</span>
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          required
          maxLength={120}
          aria-invalid={errorField === 'displayName'}
          className={inputClass}
          placeholder="e.g. Bhuj Terracotta Collective"
        />
      </div>

      <div>
        <label htmlFor="descriptionMd" className="mb-1 block text-sm font-medium">
          What do you make?
        </label>
        <textarea
          id="descriptionMd"
          name="descriptionMd"
          rows={3}
          maxLength={2000}
          className={inputClass}
          placeholder="A short description of your eco-friendly products."
        />
      </div>

      <div>
        <label htmlFor="ecoCredentials" className="mb-1 block text-sm font-medium">
          Eco / sustainability credentials
        </label>
        <textarea
          id="ecoCredentials"
          name="ecoCredentials"
          rows={2}
          maxLength={1000}
          className={inputClass}
          placeholder="Certifications, materials, who makes them, how they're sourced."
        />
      </div>

      <div>
        <label htmlFor="gstin" className="mb-1 block text-sm font-medium">
          GSTIN <span className="text-[rgb(var(--muted-foreground))]">(optional)</span>
        </label>
        <input
          id="gstin"
          name="gstin"
          type="text"
          maxLength={15}
          aria-invalid={errorField === 'gstin'}
          className={inputClass}
          placeholder="15-character GST number, if you have one"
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
        className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-60"
      >
        {isPending ? 'Submitting…' : 'Apply to sell on Sahayog Bazaar'}
      </button>
    </form>
  );
}
