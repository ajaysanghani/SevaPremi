'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';
import { hubInterestSignalSchema } from '@sevapremi/validators';
import { useTrack } from '@sevapremi/analytics';
import type { HubFormCopy } from '../content';
import { submitHubInterest } from '../actions';

// RHF must use the INPUT shape (fields with .default() are optional pre-parse).
type FormValues = z.input<typeof hubInterestSignalSchema>;

const INPUT_CLASS =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-gray-700';

export function HubApplyForm({
  locale,
  copy,
  circleNames,
}: {
  locale: string;
  copy: HubFormCopy;
  circleNames: string[];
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
    resolver: zodResolver(hubInterestSignalSchema),
    defaultValues: {
      circlesInterested: [],
      source: 'landing_page',
    },
  });

  function onSubmit(values: FormValues) {
    setServerError('');
    startTransition(async () => {
      const result = await submitHubInterest(values);
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      setSubmitted(true);
      track({
        event: 'cocreation_interest_submitted',
        locale,
        entity_type: 'hub_interest_signal',
        entity_id: 'pending',
        stage: 'recruitment',
        viewer_personas: [],
        org_type: values.orgType,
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
      {/* Org type + org name */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="hif-org-type" className={LABEL_CLASS}>
            {copy.fields.orgType}
          </label>
          <select
            id="hif-org-type"
            defaultValue=""
            {...register('orgType')}
            className={INPUT_CLASS}
          >
            <option value="" disabled>
              Choose…
            </option>
            {copy.orgTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {errors.orgType && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.orgType.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="hif-org-name" className={LABEL_CLASS}>
            {copy.fields.orgName}
          </label>
          <input
            id="hif-org-name"
            type="text"
            autoComplete="organization"
            {...register('orgName')}
            placeholder={copy.fields.orgNamePlaceholder}
            className={INPUT_CLASS}
          />
          {errors.orgName && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.orgName.message}
            </p>
          )}
        </div>
      </div>

      {/* Contact name + role */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="hif-contact-name" className={LABEL_CLASS}>
            {copy.fields.contactName}
          </label>
          <input
            id="hif-contact-name"
            type="text"
            autoComplete="name"
            {...register('contactName')}
            placeholder={copy.fields.contactNamePlaceholder}
            className={INPUT_CLASS}
          />
          {errors.contactName && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.contactName.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="hif-role" className={LABEL_CLASS}>
            {copy.fields.roleInOrg}
          </label>
          <input
            id="hif-role"
            type="text"
            autoComplete="organization-title"
            {...register('roleInOrg')}
            placeholder={copy.fields.roleInOrgPlaceholder}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Phone + email */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="hif-phone" className={LABEL_CLASS}>
            {copy.fields.phone}
          </label>
          <input
            id="hif-phone"
            type="tel"
            autoComplete="tel"
            {...register('phone')}
            placeholder={copy.fields.phonePlaceholder}
            className={INPUT_CLASS}
          />
          {errors.phone && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.phone.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="hif-email" className={LABEL_CLASS}>
            {copy.fields.email}
          </label>
          <input
            id="hif-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            placeholder={copy.fields.emailPlaceholder}
            className={INPUT_CLASS}
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      {/* Locality + expected members */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="hif-locality" className={LABEL_CLASS}>
            {copy.fields.locality}
          </label>
          <input
            id="hif-locality"
            type="text"
            {...register('localityText')}
            placeholder={copy.fields.localityPlaceholder}
            className={INPUT_CLASS}
          />
          {errors.localityText && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.localityText.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="hif-expected" className={LABEL_CLASS}>
            {copy.fields.expectedMembers}
          </label>
          <select
            id="hif-expected"
            defaultValue=""
            {...register('expectedMembers', {
              setValueAs: (v) => (v === '' ? undefined : v),
            })}
            className={INPUT_CLASS}
          >
            <option value="">Not sure yet</option>
            {copy.expectedMembersOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Circles interested */}
      <fieldset>
        <legend className={LABEL_CLASS}>{copy.fields.circles}</legend>
        <p className="mb-2 text-xs text-gray-500">{copy.fields.circlesHint}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {circleNames.map((name, i) => (
            <label
              key={name}
              htmlFor={`hif-circle-${i}`}
              className="flex cursor-pointer items-start gap-2.5 text-sm text-gray-800"
            >
              <input
                id={`hif-circle-${i}`}
                type="checkbox"
                value={name}
                {...register('circlesInterested')}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-700 focus:ring-indigo-500"
              />
              <span>{name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Why */}
      <div>
        <label htmlFor="hif-why" className={LABEL_CLASS}>
          {copy.fields.why}
        </label>
        <textarea
          id="hif-why"
          rows={3}
          maxLength={500}
          {...register('whyText')}
          placeholder={copy.fields.whyPlaceholder}
          className={INPUT_CLASS}
        />
      </div>

      {/* Consent */}
      <label
        htmlFor="hif-consent"
        className="flex cursor-pointer items-start gap-3 rounded-md border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800"
      >
        <input
          id="hif-consent"
          type="checkbox"
          {...register('contactConsentConfirmed')}
          className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-700 focus:ring-indigo-500"
        />
        <span>{copy.fields.consent}</span>
      </label>
      {errors.contactConsentConfirmed && (
        <p role="alert" className="text-xs text-red-600">
          {errors.contactConsentConfirmed.message}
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
