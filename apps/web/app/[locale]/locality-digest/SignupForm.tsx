'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { subscribeLocalityDigestSchema, type SubscribeLocalityDigest } from '@sevapremi/validators';
import { subscribeLocalityDigest } from './actions';

type Locality = { id: string; name: string; type: string };

type Props = {
  locale: string;
  localities: Locality[];
};

export function SignupForm({ locale, localities }: Props) {
  const t = useTranslations('localityDigest');
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState('');

  const form = useForm<SubscribeLocalityDigest>({
    resolver: zodResolver(subscribeLocalityDigestSchema),
    defaultValues: {
      email: '',
      locality_id: undefined,
      consent_marketing: false,
      locale,
    },
  });

  function onSubmit(values: SubscribeLocalityDigest) {
    setServerError('');
    startTransition(async () => {
      const result = await subscribeLocalityDigest(values);
      if (result.ok) {
        setSuccess(true);
      } else {
        setServerError(result.error);
      }
    });
  }

  if (success) {
    return (
      <div className="rounded-lg border border-green-100 bg-green-50 px-5 py-6 text-center">
        <p className="font-semibold text-green-800">{t('successTitle')}</p>
        <p className="mt-1 text-sm text-green-700">{t('successBody')}</p>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
      {/* Email */}
      <div>
        <label htmlFor="ld-email" className="mb-1 block text-sm font-medium text-gray-700">
          {t('emailLabel')} <span aria-hidden="true">*</span>
        </label>
        <input
          id="ld-email"
          type="email"
          autoComplete="email"
          placeholder={t('emailPlaceholder')}
          className="w-full rounded-md border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          {...form.register('email')}
          aria-describedby={form.formState.errors.email ? 'ld-email-err' : undefined}
          aria-invalid={!!form.formState.errors.email}
        />
        {form.formState.errors.email && (
          <p id="ld-email-err" role="alert" className="mt-1 text-xs text-red-600">
            {form.formState.errors.email.message}
          </p>
        )}
      </div>

      {/* Locality (optional) */}
      {localities.length > 0 && (
        <div>
          <label htmlFor="ld-locality" className="mb-1 block text-sm font-medium text-gray-700">
            {t('localityLabel')}
          </label>
          <select
            id="ld-locality"
            className="w-full rounded-md border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            {...form.register('locality_id')}
          >
            <option value="">{t('localityPlaceholder')}</option>
            {localities.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Marketing consent */}
      <div className="flex items-start gap-3">
        <input
          id="ld-consent"
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          {...form.register('consent_marketing')}
        />
        <label htmlFor="ld-consent" className="text-sm text-gray-600">
          {t('consentLabel')}
        </label>
      </div>

      {serverError && (
        <p role="alert" className="text-xs text-red-600">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-60"
      >
        {isPending ? t('submitting') : t('submit')}
      </button>
    </form>
  );
}
