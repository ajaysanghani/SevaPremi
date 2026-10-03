'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { featureRequestInput, type FeatureRequestInput } from '@sevapremi/validators';
import { submitFeatureRequest } from '../actions';

type Props = {
  labels: {
    titleLabel: string;
    titlePlaceholder: string;
    titleHint: string;
    bodyLabel: string;
    bodyPlaceholder: string;
    bodyHint: string;
    submit: string;
    cancel: string;
    successTitle: string;
    successBody: string;
    backToBoard: string;
  };
};

export function FeatureRequestForm({ labels }: Props) {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FeatureRequestInput>({
    resolver: zodResolver(featureRequestInput),
  });

  function onSubmit(data: FeatureRequestInput) {
    setServerError(null);
    startTransition(async () => {
      const result = await submitFeatureRequest(data);
      if (result.ok) {
        setSubmitted(true);
      } else {
        setServerError(result.error);
      }
    });
  }

  if (submitted) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 px-6 py-10 text-center">
        <CheckCircle className="mx-auto mb-3 h-10 w-10 text-green-500" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-gray-900">{labels.successTitle}</h2>
        <p className="mt-1 text-sm text-gray-600">{labels.successBody}</p>
        <Link
          href="/help/feature-requests"
          className="mt-6 inline-block text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          {labels.backToBoard}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{serverError}</p>
        </div>
      )}

      {/* Title */}
      <div>
        <label htmlFor="fr-title" className="block text-sm font-medium text-gray-900">
          {labels.titleLabel}
        </label>
        <input
          id="fr-title"
          type="text"
          autoComplete="off"
          placeholder={labels.titlePlaceholder}
          aria-describedby="fr-title-hint fr-title-error"
          aria-invalid={errors.title ? 'true' : undefined}
          className="mt-1.5 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 aria-[invalid=true]:border-red-400"
          {...register('title')}
        />
        <p id="fr-title-hint" className="mt-1 text-xs text-gray-400">
          {labels.titleHint}
        </p>
        {errors.title && (
          <p id="fr-title-error" role="alert" className="mt-1 text-xs text-red-600">
            {errors.title.message}
          </p>
        )}
      </div>

      {/* Body */}
      <div>
        <label htmlFor="fr-body" className="block text-sm font-medium text-gray-900">
          {labels.bodyLabel}
        </label>
        <textarea
          id="fr-body"
          rows={6}
          placeholder={labels.bodyPlaceholder}
          aria-describedby="fr-body-hint fr-body-error"
          aria-invalid={errors.body ? 'true' : undefined}
          className="mt-1.5 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 aria-[invalid=true]:border-red-400"
          {...register('body')}
        />
        <p id="fr-body-hint" className="mt-1 text-xs text-gray-400">
          {labels.bodyHint}
        </p>
        {errors.body && (
          <p id="fr-body-error" role="alert" className="mt-1 text-xs text-red-600">
            {errors.body.message}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting || isPending}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 disabled:opacity-50"
        >
          {labels.submit}
        </button>
        <Link
          href="/help/feature-requests"
          className="text-sm font-medium text-gray-500 hover:text-gray-700"
        >
          {labels.cancel}
        </Link>
      </div>
    </form>
  );
}
