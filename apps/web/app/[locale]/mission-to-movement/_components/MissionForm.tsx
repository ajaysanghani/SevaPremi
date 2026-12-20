'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm, type FieldErrors, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MISSION_AGE_GROUPS,
  MISSION_CATEGORIES,
  MISSION_STAGES,
  MISSION_SUPPORT,
  MISSION_WORKING,
  missionSubmissionSchema,
  type MissionFormValues,
  type MissionSubmission,
} from '@sevapremi/validators';
import { Button, buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { CONTACT_EMAIL, waContactUrl } from '@/lib/constants';
import type { SubmitResponse } from '@/lib/mission/kit';
import { composeMissionMessage } from '../compose-message';
import { useMissionTrack } from './analytics';
import { CheckField, ChoiceGroup, SelectField, TextArea, TextField } from './fields';
import { KitCheckout } from './KitCheckout';

type Step = { title: string; fields: FieldPath<MissionFormValues>[] };

const STEPS: Step[] = [
  { title: 'About you', fields: ['fullName', 'email', 'mobile', 'city', 'state', 'role'] },
  {
    title: 'About your mission',
    fields: [
      'initiativeName',
      'missionSentence',
      'problem',
      'beneficiaries',
      'importance',
      'threeYearChange',
    ],
  },
  { title: 'Where you are today', fields: ['capabilities'] },
  { title: 'Your next milestone', fields: ['ninetyDayGoal', 'challenge', 'agreePrivacy'] },
];

/** Only the signed token is kept, never an answer, so a closed tab can return to payment. */
const STORAGE_KEY = 'm2m-checkout';

export function MissionForm({ locale, formOpen }: { locale: string; formOpen: boolean }) {
  const track = useMissionTrack(locale);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<SubmitResponse | null>(null);
  const [problem, setProblem] = useState<'' | 'save' | 'busy' | 'closed'>(formOpen ? '' : 'closed');
  const started = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<MissionFormValues, unknown, MissionSubmission>({
    resolver: zodResolver(missionSubmissionSchema),
    defaultValues: { support: [], agreePrivacy: false, agreeUpdates: false, wantsToConnect: false },
  });

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) setSaved(JSON.parse(stored) as SubmitResponse);
    } catch {
      // Storage can be blocked; the form still works without it.
    }
  }, []);

  function goTo(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function next() {
    if (!(await trigger(STEPS[step]?.fields, { shouldFocus: true }))) return;
    track('mission_form_step_completed', { step: step + 1 });
    goTo(step + 1);
  }

  async function save(values: MissionSubmission) {
    if (!formOpen) return;
    setProblem('');
    try {
      const res = await fetch('/api/mission/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, website: honeypot.current?.value }),
      });
      if (!res.ok) {
        setProblem(res.status === 429 ? 'busy' : 'save');
        return;
      }
      const result = (await res.json()) as SubmitResponse;
      track('mission_form_submitted');
      setSaved(result);
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      } catch {
        // See above.
      }
    } catch {
      setProblem('save');
    }
  }

  /** An error on an earlier step is not visible here, so go to it. */
  function showError(invalid: FieldErrors<MissionFormValues>) {
    const index = STEPS.findIndex(({ fields }) => fields.some((name) => name in invalid));
    if (index === -1) setProblem('save');
    else if (index !== step) goTo(index);
  }

  if (saved) {
    const { fullName: name, email, mobile: contact } = getValues();
    return (
      <KitCheckout
        locale={locale}
        saved={saved}
        prefill={{ name, email, contact }}
        onRestart={() => {
          try {
            sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            // See above.
          }
          setSaved(null);
          setStep(0);
        }}
      />
    );
  }

  const isLast = step === STEPS.length - 1;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(save, showError)}
      onFocus={() => {
        if (started.current) return;
        started.current = true;
        track('mission_form_started');
      }}
      // Enter in a text box moves on a step rather than submitting a half-seen form.
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !isLast && e.target instanceof HTMLInputElement) {
          e.preventDefault();
          void next();
        }
      }}
      className="ph-no-capture"
    >
      <p className="text-ink-muted text-sm" aria-live="polite">
        Step {step + 1} of {STEPS.length}
      </p>
      <progress
        value={step + 1}
        max={STEPS.length}
        aria-label="Form progress"
        className="[&::-moz-progress-bar]:bg-brand-700 [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-brand-700 bg-border mt-2 block h-1.5 w-full appearance-none overflow-hidden rounded-full"
      />
      <h3
        ref={heading}
        tabIndex={-1}
        className="font-display text-title text-ink mt-5 font-bold focus:outline-none"
      >
        {STEPS[step]?.title}
      </h3>

      <div className="mt-6 space-y-6">
        {step === 0 ? (
          <>
            <p className="text-ink-muted text-base">
              We need your name, email and mobile number. Everything else in this form is optional.
              If you are under 18, please ask a parent or guardian to fill it in with you.
            </p>
            <TextField
              label="Full name"
              required
              autoComplete="name"
              field={register('fullName')}
              error={errors.fullName}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                label="Email address"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                field={register('email')}
                error={errors.email}
              />
              <TextField
                label="Mobile number"
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                field={register('mobile')}
                error={errors.mobile}
              />
              <TextField
                label="City"
                autoComplete="address-level2"
                field={register('city')}
                error={errors.city}
              />
              <TextField
                label="State"
                autoComplete="address-level1"
                field={register('state')}
                error={errors.state}
              />
              <SelectField
                label="Age group"
                placeholder="Prefer not to say"
                options={MISSION_AGE_GROUPS}
                field={register('ageGroup')}
              />
              <TextField
                label="Current profession or role"
                autoComplete="organization-title"
                field={register('role')}
                error={errors.role}
              />
            </div>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                label="What would you like to call your initiative?"
                field={register('initiativeName')}
                error={errors.initiativeName}
              />
              <SelectField
                label="What kind of initiative are you exploring?"
                placeholder="Choose one"
                options={MISSION_CATEGORIES}
                field={register('category')}
              />
            </div>
            <TextArea
              label="Describe your mission in one sentence"
              hint="A rough sentence is fine. You can change it later."
              rows={2}
              field={register('missionSentence')}
              error={errors.missionSentence}
            />
            <TextArea
              label="What problem are you trying to solve?"
              field={register('problem')}
              error={errors.problem}
            />
            <TextArea
              label="Who will benefit from your initiative?"
              rows={2}
              field={register('beneficiaries')}
              error={errors.beneficiaries}
            />
            <TextArea
              label="Why is this mission important to you?"
              field={register('importance')}
              error={errors.importance}
            />
            <TextArea
              label="What change would you like to see in the next three years?"
              field={register('threeYearChange')}
              error={errors.threeYearChange}
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <ChoiceGroup
              legend="What stage are you at?"
              type="radio"
              options={MISSION_STAGES}
              field={register('stage')}
            />
            <ChoiceGroup
              legend="Are you working alone or with a team?"
              type="radio"
              options={MISSION_WORKING}
              field={register('working')}
            />
            <TextArea
              label="What capabilities do you already have?"
              hint="Skills, experience, contacts, tools, time."
              field={register('capabilities')}
              error={errors.capabilities}
            />
            <ChoiceGroup
              legend="What expertise or support are you looking for?"
              hint="Choose as many as you like. This helps us understand your needs; we cannot promise a match."
              type="checkbox"
              options={MISSION_SUPPORT}
              field={register('support')}
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <TextArea
              label="What would you like to accomplish in the next 90 days?"
              field={register('ninetyDayGoal')}
              error={errors.ninetyDayGoal}
            />
            <TextArea
              label="What is your biggest current challenge?"
              field={register('challenge')}
              error={errors.challenge}
            />
            <div className="space-y-4">
              <CheckField field={register('wantsToConnect')}>
                I would like to connect with others working on similar missions.
              </CheckField>
              <CheckField field={register('agreeUpdates')}>
                I agree to receive relevant communication about my mission and opportunities for
                collaboration.
              </CheckField>
              <CheckField field={register('agreePrivacy')} error={errors.agreePrivacy}>
                I understand that my information will be used according to the{' '}
                <Link href="/privacy" target="_blank" className="text-brand-700 underline">
                  privacy policy
                </Link>
                . <span className="text-ink-muted">(required)</span>
              </CheckField>
            </div>
          </>
        ) : null}
      </div>

      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          Leave this empty
          <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {problem && isLast ? (
        <div role="alert" className="bg-saffron-50 ring-saffron-600/40 mt-6 rounded-lg p-4 ring-1">
          <p className="text-ink text-base">
            {problem === 'closed'
              ? 'The online form opens soon. Until then, send your answers to us directly.'
              : problem === 'busy'
                ? 'This form has been sent several times from your connection. Wait ten minutes and try again, or send your answers directly.'
                : 'Your mission was not saved. Your answers are still here: check your connection and try again, or send them directly.'}
          </p>
          <SendDirectly getValues={getValues} />
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        {step > 0 ? (
          <Button variant="outline" tone="indigo" size="lg" onClick={() => goTo(step - 1)}>
            Back
          </Button>
        ) : null}
        {isLast ? (
          formOpen ? (
            <Button key="save" type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Saving your mission…' : 'Save my mission'}
            </Button>
          ) : null
        ) : (
          <Button key="next" size="lg" onClick={next}>
            Continue
          </Button>
        )}
      </div>
    </form>
  );
}

function SendDirectly({ getValues }: { getValues: () => MissionFormValues }) {
  const message = composeMissionMessage(getValues());
  return (
    <div className="mt-3 flex flex-wrap gap-3">
      <a
        href={waContactUrl(message)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ tone: 'success' })}
      >
        Send on WhatsApp
      </a>
      <a
        href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('My mission')}&body=${encodeURIComponent(message)}`}
        className={buttonVariants({ variant: 'outline', tone: 'indigo' })}
      >
        Send by email
      </a>
    </div>
  );
}
