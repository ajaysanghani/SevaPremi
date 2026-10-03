'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';
import { saathiInterestSignalSchema } from '@sevapremi/validators';
import { useTrack } from '@sevapremi/analytics';
import type { FellowshipFormCopy } from '../content';
import { submitSaathiInterest } from '../actions';

// RHF must use the INPUT shape (fields with .default() are optional pre-parse).
type FormValues = z.input<typeof saathiInterestSignalSchema>;

export function ExpressInterestForm({
  locale,
  copy,
}: {
  locale: string;
  copy: FellowshipFormCopy;
}) {
  const track = useTrack();

  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(saathiInterestSignalSchema),
    defaultValues: {
      languages: [],
      source: 'landing_page',
    },
  });

  function onSubmit(values: FormValues) {
    setServerError('');
    startTransition(async () => {
      const result = await submitSaathiInterest(values);
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      setSubmitted(true);
      track({
        event: 'saathi_interest_signal_submitted',
        locale,
        entity_type: 'saathi_interest_signal',
        entity_id: 'pending',
        stage: 'recruitment',
        viewer_personas: [],
        source: values.source,
      });
    });
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-300 bg-white p-6 text-gray-900"
      >
        <CheckCircle2 className="mb-3 h-7 w-7 text-emerald-600" aria-hidden="true" />
        <p className="mb-2 text-lg font-semibold">{copy.success.title}</p>
        <p className="text-sm text-gray-700">{copy.success.body}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5 rounded-lg bg-white p-6 text-gray-900 shadow-sm sm:p-8"
    >
      {/* Name */}
      <div>
        <label htmlFor="sif-name" className="mb-1 block text-sm font-medium text-gray-700">
          {copy.fields.name}
        </label>
        <input
          id="sif-name"
          type="text"
          autoComplete="name"
          {...register('name')}
          placeholder={copy.fields.namePlaceholder}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        {errors.name && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* Phone */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="sif-phone" className="mb-1 block text-sm font-medium text-gray-700">
            {copy.fields.phone}
          </label>
          <input
            id="sif-phone"
            type="tel"
            autoComplete="tel"
            {...register('phone')}
            placeholder={copy.fields.phonePlaceholder}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {errors.phone && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.phone.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="sif-email" className="mb-1 block text-sm font-medium text-gray-700">
            {copy.fields.email}
          </label>
          <input
            id="sif-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            placeholder={copy.fields.emailPlaceholder}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      {/* Locality */}
      <div>
        <label htmlFor="sif-locality" className="mb-1 block text-sm font-medium text-gray-700">
          {copy.fields.locality}
        </label>
        <input
          id="sif-locality"
          type="text"
          {...register('localityText')}
          placeholder={copy.fields.localityPlaceholder}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        {errors.localityText && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {errors.localityText.message}
          </p>
        )}
      </div>

      {/* Age + Languages */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="sif-age" className="mb-1 block text-sm font-medium text-gray-700">
            {copy.fields.age}
          </label>
          <input
            id="sif-age"
            type="number"
            min={16}
            max={100}
            {...register('age', {
              setValueAs: (v) =>
                v === '' || v === null || Number.isNaN(Number(v)) ? undefined : Number(v),
            })}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {errors.age && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.age.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="sif-languages" className="mb-1 block text-sm font-medium text-gray-700">
            {copy.fields.languages}
          </label>
          <input
            id="sif-languages"
            type="text"
            {...register('languages' as never, {
              setValueAs: (v: unknown) =>
                typeof v === 'string'
                  ? v
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : Array.isArray(v)
                    ? v
                    : [],
            })}
            placeholder={copy.fields.languagesPlaceholder}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Why */}
      <div>
        <label htmlFor="sif-why" className="mb-1 block text-sm font-medium text-gray-700">
          {copy.fields.why}
        </label>
        <textarea
          id="sif-why"
          rows={3}
          maxLength={500}
          {...register('whyText')}
          placeholder={copy.fields.whyPlaceholder}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Past */}
      <div>
        <label htmlFor="sif-past" className="mb-1 block text-sm font-medium text-gray-700">
          {copy.fields.past}
        </label>
        <textarea
          id="sif-past"
          rows={3}
          maxLength={500}
          {...register('pastCommunityWorkText')}
          placeholder={copy.fields.pastPlaceholder}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Confirmations */}
      <fieldset className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Confirm
        </legend>
        {(
          [
            ['time3To6MonthsConfirmed', 'time'],
            ['noPoliticalRoleConfirmed', 'noPolitical'],
            ['charterReadConfirmed', 'charterRead'],
          ] as const
        ).map(([fieldName, copyKey]) => (
          <label
            key={fieldName}
            htmlFor={`sif-${fieldName}`}
            className="flex cursor-pointer items-start gap-3 text-sm text-gray-800"
          >
            <input
              id={`sif-${fieldName}`}
              type="checkbox"
              {...register(fieldName)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-700 focus:ring-indigo-500"
            />
            <span>
              {copy.fields[copyKey]}
              {fieldName === 'charterReadConfirmed' && (
                <>
                  {' '}
                  <a
                    href={`/${locale}/help/charter`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-700 underline"
                  >
                    {copy.charterLink}
                  </a>
                </>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      {(errors.time3To6MonthsConfirmed ||
        errors.noPoliticalRoleConfirmed ||
        errors.charterReadConfirmed) && (
        <p role="alert" className="text-xs text-red-600">
          {copy.error.validation}
        </p>
      )}

      {serverError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {copy.submitting}
          </>
        ) : (
          copy.submit
        )}
      </button>
    </form>
  );
}
