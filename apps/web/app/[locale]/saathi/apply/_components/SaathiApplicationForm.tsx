'use client';

import { useRef, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Upload } from 'lucide-react';
import { saathiApplicationFileLimits } from '@sevapremi/validators';
import { useTrack } from '@sevapremi/analytics';
import { useRouter } from '@/i18n/routing';
import { submitSaathiApplication } from '../actions';

type Props = {
  locale: string;
  userId: string;
  userEmail: string;
};

export function SaathiApplicationForm({ locale, userEmail }: Props) {
  const t = useTranslations('saathiApplication');
  const track = useTrack();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string>('');
  const [errorField, setErrorField] = useState<string>('');
  const [hasStarted, setHasStarted] = useState(false);

  function onFirstInteraction() {
    if (hasStarted) return;
    setHasStarted(true);
    track({
      event: 'saathi_application_started',
      locale,
      entity_type: 'saathi_application',
      entity_id: 'pending',
      stage: 'recruitment',
      viewer_personas: [],
    });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError('');
    setErrorField('');
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);

    startTransition(async () => {
      const result = await submitSaathiApplication(formData);
      if (!result.ok) {
        // Translate a small set of known error keys; otherwise show generic.
        const knownKeys = [
          'loginRequired',
          'duplicate',
          'uploadFailed',
          'fileTooLarge',
          'fileType',
          'validation',
          'generic',
        ];
        if (knownKeys.includes(result.error)) {
          setServerError(t(`error.${result.error}`));
        } else {
          // Field-level Zod messages come through unchanged.
          setServerError(result.error);
        }
        if (result.field) setErrorField(result.field);
        return;
      }
      track({
        event: 'saathi_application_submitted',
        locale,
        entity_type: 'saathi_application',
        entity_id: result.applicationId,
        stage: 'recruitment',
        viewer_personas: [],
      });
      router.push('/saathi/apply/success');
    });
  }

  const inputClass =
    'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelClass = 'mb-1 block text-sm font-medium text-gray-700';
  const errorClass = 'mt-1 text-xs text-red-600';
  const sectionClass = 'rounded-lg border border-gray-100 bg-white p-6 shadow-sm';
  const sectionLeadClass = 'mb-6 text-sm text-gray-600';

  function fieldErr(field: string) {
    if (!serverError || errorField !== field) return null;
    return (
      <p role="alert" className={errorClass}>
        {serverError}
      </p>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onFocusCapture={onFirstInteraction}
      noValidate
      encType="multipart/form-data"
      className="space-y-6"
      aria-describedby={serverError && !errorField ? 'sa-form-error' : undefined}
    >
      {/* Identity */}
      <fieldset className={sectionClass}>
        <legend className="mb-2 text-base font-semibold text-gray-900">
          {t('sections.identity.title')}
        </legend>
        <p className={sectionLeadClass}>{t('sections.identity.lead')}</p>

        <div className="space-y-4">
          <div>
            <label htmlFor="sa-name" className={labelClass}>
              {t('fields.legalFullName')}
            </label>
            <input
              id="sa-name"
              name="legalFullName"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
              placeholder={t('fields.legalFullNamePlaceholder')}
              className={inputClass}
            />
            {fieldErr('legalFullName')}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sa-phone" className={labelClass}>
                {t('fields.phone')}
              </label>
              <input
                id="sa-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                placeholder={t('fields.phonePlaceholder')}
                className={inputClass}
              />
              {fieldErr('phone')}
            </div>
            <div>
              <label htmlFor="sa-email" className={labelClass}>
                {t('fields.email')}
              </label>
              <input
                id="sa-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={userEmail}
                placeholder={t('fields.emailPlaceholder')}
                className={inputClass}
              />
              {fieldErr('email')}
            </div>
          </div>

          <div>
            <label htmlFor="sa-dob" className={labelClass}>
              {t('fields.dateOfBirth')}
            </label>
            <input
              id="sa-dob"
              name="dateOfBirth"
              type="date"
              autoComplete="bday"
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      {/* Documents */}
      <fieldset className={sectionClass}>
        <legend className="mb-2 text-base font-semibold text-gray-900">
          {t('sections.documents.title')}
        </legend>
        <p className={sectionLeadClass}>{t('sections.documents.lead')}</p>

        <div className="space-y-5">
          <div>
            <label htmlFor="sa-aadhaar4" className={labelClass}>
              {t('fields.aadhaarLast4')}
            </label>
            <input
              id="sa-aadhaar4"
              name="aadhaarLast4"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              required
              placeholder={t('fields.aadhaarLast4Placeholder')}
              className={`${inputClass} max-w-[8rem] tracking-widest`}
            />
            <p className="mt-1 text-xs text-gray-500">{t('sections.documents.aadhaarNote')}</p>
            {fieldErr('aadhaarLast4')}
          </div>

          <div>
            <label htmlFor="sa-aadhaar-file" className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {t('fields.aadhaarFile')}
              </span>
            </label>
            <input
              id="sa-aadhaar-file"
              name="aadhaarFile"
              type="file"
              accept={saathiApplicationFileLimits.aadhaar.acceptAttr}
              required
              className="block w-full text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-900 hover:file:bg-indigo-200"
            />
            {fieldErr('aadhaarFile')}
          </div>

          <div>
            <label htmlFor="sa-photo-file" className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {t('fields.photoFile')}
              </span>
            </label>
            <input
              id="sa-photo-file"
              name="photoFile"
              type="file"
              accept={saathiApplicationFileLimits.photo.acceptAttr}
              required
              className="block w-full text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-900 hover:file:bg-indigo-200"
            />
            <p className="mt-1 text-xs text-gray-500">{t('sections.documents.photoNote')}</p>
            {fieldErr('photoFile')}
          </div>

          <div>
            <label htmlFor="sa-video" className={labelClass}>
              {t('fields.videoIntroUrl')}
            </label>
            <input
              id="sa-video"
              name="videoIntroUrl"
              type="url"
              required
              placeholder={t('fields.videoIntroUrlPlaceholder')}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-500">{t('sections.documents.videoNote')}</p>
            {fieldErr('videoIntroUrl')}
          </div>
        </div>
      </fieldset>

      {/* Fellowship plan */}
      <fieldset className={sectionClass}>
        <legend className="mb-2 text-base font-semibold text-gray-900">
          {t('sections.fellowship.title')}
        </legend>
        <p className={sectionLeadClass}>{t('sections.fellowship.lead')}</p>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sa-duration" className={labelClass}>
                {t('fields.proposedDurationMonths')}
              </label>
              <input
                id="sa-duration"
                name="proposedDurationMonths"
                type="number"
                min={1}
                max={6}
                required
                defaultValue={3}
                className={inputClass}
              />
              {fieldErr('proposedDurationMonths')}
            </div>
            <div>
              <label htmlFor="sa-hours" className={labelClass}>
                {t('fields.proposedHoursPerWeek')}
              </label>
              <input
                id="sa-hours"
                name="proposedHoursPerWeek"
                type="number"
                min={5}
                max={50}
                required
                defaultValue={20}
                className={inputClass}
              />
              {fieldErr('proposedHoursPerWeek')}
            </div>
          </div>

          <div>
            <label htmlFor="sa-skills" className={labelClass}>
              {t('fields.keySkills')}
            </label>
            <input
              id="sa-skills"
              name="keySkills"
              type="text"
              required
              placeholder={t('fields.keySkillsPlaceholder')}
              className={inputClass}
            />
            {fieldErr('keySkills')}
          </div>

          <div>
            <label htmlFor="sa-locality" className={labelClass}>
              {t('fields.localityText')}
            </label>
            <input
              id="sa-locality"
              name="localityText"
              type="text"
              required
              placeholder={t('fields.localityTextPlaceholder')}
              className={inputClass}
            />
            {fieldErr('localityText')}
          </div>
        </div>
      </fieldset>

      {/* Story */}
      <fieldset className={sectionClass}>
        <legend className="mb-2 text-base font-semibold text-gray-900">
          {t('sections.story.title')}
        </legend>
        <p className={sectionLeadClass}>{t('sections.story.lead')}</p>

        <div className="space-y-4">
          <div>
            <label htmlFor="sa-why" className={labelClass}>
              {t('fields.whyText')}
            </label>
            <textarea
              id="sa-why"
              name="whyText"
              rows={5}
              minLength={50}
              maxLength={1000}
              required
              placeholder={t('fields.whyTextPlaceholder')}
              className={inputClass}
            />
            {fieldErr('whyText')}
          </div>

          <div>
            <label htmlFor="sa-past" className={labelClass}>
              {t('fields.pastCommunityWorkText')}
            </label>
            <textarea
              id="sa-past"
              name="pastCommunityWorkText"
              rows={4}
              maxLength={1000}
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      {/* Confirmations */}
      <fieldset className={sectionClass}>
        <legend className="mb-2 text-base font-semibold text-gray-900">
          {t('sections.confirm.title')}
        </legend>
        <p className={sectionLeadClass}>{t('sections.confirm.lead')}</p>

        <div className="space-y-3">
          {(
            [
              ['charterReadConfirmed', 'charterRead', true],
              ['noPoliticalRoleConfirmed', 'noPolitical', false],
              ['age18PlusConfirmed', 'age18Plus', false],
            ] as const
          ).map(([fieldName, copyKey, withCharterLink]) => (
            <label
              key={fieldName}
              htmlFor={`sa-${fieldName}`}
              className="flex cursor-pointer items-start gap-3 text-sm text-gray-800"
            >
              <input
                id={`sa-${fieldName}`}
                name={fieldName}
                type="checkbox"
                required
                className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-700 focus:ring-indigo-500"
              />
              <span>
                {t(`fields.${copyKey}`)}
                {withCharterLink && (
                  <>
                    {' '}
                    <a
                      href={`/${locale}/help/charter`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-700 underline"
                    >
                      {t('fields.charterLink')}
                    </a>
                  </>
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {serverError && !errorField && (
        <p
          id="sa-form-error"
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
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
            {t('submitting')}
          </>
        ) : (
          t('submit')
        )}
      </button>
    </form>
  );
}
