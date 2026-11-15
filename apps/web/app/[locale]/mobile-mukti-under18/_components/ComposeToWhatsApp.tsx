'use client';

import { useEffect, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MessageCircle } from 'lucide-react';
import type { z } from 'zod';
import {
  smartHumanComposeSchema,
  type SmartHumanComposeInput,
  type SmartHumanIntent,
} from '@sevapremi/validators';
import { buttonVariants, cn } from '@sevapremi/ui';
import { CopyButton } from '@/components/CopyButton';
import { CONTACT_EMAIL, waContactUrl } from '@/lib/constants';
import { ROLE_COPY, mobileMuktiUnder18 as c } from '../content';
import { composeMessage } from '../compose-message';
import { useRole } from './RoleContext';
import { useCtaClicked } from './analytics';

// RHF works on the INPUT shape — `message` has a .default() and so is optional
// before parsing.
type FormValues = z.input<typeof smartHumanComposeSchema>;

const FIELD =
  'bg-surface-raised ring-border focus:ring-ring w-full rounded-xl px-4 py-3 text-base ring-1 focus:outline-none focus:ring-2';

/**
 * The page's one way to reach us: five fields, and the button hands a readable
 * message to WhatsApp. Nothing is submitted anywhere and nothing is stored —
 * WhatsApp carries the sender's number, so the form never asks for one.
 * Copy-the-message and email fallbacks cover desktops without WhatsApp.
 */
export function ComposeToWhatsApp({
  locale,
  intent,
}: {
  locale: string;
  intent: SmartHumanIntent;
}) {
  const block = c.compose[intent];
  const { role, copy } = useRole();
  const ctaClicked = useCtaClicked(locale);
  const uid = useId();
  const [message, setMessage] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(smartHumanComposeSchema),
    defaultValues: { name: '', place: '', role, pilot: 'yes', message: '' },
  });

  // The chooser at the top of the page owns the role; keep the select in step.
  useEffect(() => {
    setValue('role', role);
  }, [role, setValue]);

  // Keep the outgoing message in step with the fields, so the WhatsApp link,
  // the copy button and the mailto: all carry exactly what the visitor typed.
  useEffect(() => {
    function refresh(values: FormValues) {
      const parsed = smartHumanComposeSchema.safeParse(values);
      setMessage(parsed.success ? composeMessage(parsed.data, intent) : '');
    }
    refresh(getValues());
    const sub = watch((values) => refresh(values as FormValues));
    return () => sub.unsubscribe();
  }, [watch, getValues, intent]);

  const body = message || block.messageHeading;
  const whatsappHref = waContactUrl(body);
  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    block.emailSubject,
  )}&body=${encodeURIComponent(body)}`;

  function open(values: SmartHumanComposeInput) {
    ctaClicked(`compose_${intent}`, values.role, block.id);
    window.open(waContactUrl(composeMessage(values, intent)), '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="bg-surface-sunken ring-border rounded-3xl p-5 ring-1 sm:p-8 print:hidden">
      <h3 className="font-display text-title sm:text-title-lg text-ink font-bold">{block.title}</h3>
      <p className="text-ink-muted mt-2 text-base leading-relaxed">{block.lead}</p>

      {/* Coaching copy — shaped to the chosen role, so an empty form is never a blank wall. */}
      <p className="border-sevapremi-saffronRule text-ink mt-4 border-l-4 pl-4 text-base leading-relaxed">
        {copy.coach}
      </p>

      <form
        onSubmit={handleSubmit((values) =>
          open(smartHumanComposeSchema.parse(values) as SmartHumanComposeInput),
        )}
        noValidate
        className="ph-no-capture mt-6 space-y-5"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-name`} className="text-ink mb-1 block text-base font-semibold">
              {c.compose.fields.name}
            </label>
            <input
              id={`${uid}-name`}
              type="text"
              autoComplete="name"
              placeholder={c.compose.fields.namePlaceholder}
              className={FIELD}
              {...register('name')}
            />
            {errors.name ? (
              <p role="alert" className="text-danger mt-1 text-sm">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor={`${uid}-place`} className="text-ink mb-1 block text-base font-semibold">
              {c.compose.fields.place}
            </label>
            <input
              id={`${uid}-place`}
              type="text"
              autoComplete="address-level2"
              placeholder={c.compose.fields.placePlaceholder}
              className={FIELD}
              {...register('place')}
            />
            {errors.place ? (
              <p role="alert" className="text-danger mt-1 text-sm">
                {errors.place.message}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-role`} className="text-ink mb-1 block text-base font-semibold">
            {c.compose.fields.role}
          </label>
          <select id={`${uid}-role`} className={FIELD} {...register('role')}>
            {ROLE_COPY.map((r) => (
              <option key={r.key} value={r.key}>
                {r.chip}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="text-ink mb-2 text-base font-semibold">
            {c.compose.fields.pilot}
          </legend>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ['yes', c.compose.fields.pilotYes],
                ['no', c.compose.fields.pilotNo],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className="text-ink inline-flex min-h-[44px] items-center gap-2 text-base"
              >
                <input
                  type="radio"
                  value={value}
                  className="accent-sevapremi-indigoDeep h-5 w-5"
                  {...register('pilot')}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${uid}-message`} className="text-ink mb-1 block text-base font-semibold">
            {block.noteLabel}
          </label>
          <textarea
            id={`${uid}-message`}
            rows={3}
            placeholder={block.notePlaceholder}
            className={FIELD}
            {...register('message')}
          />
          {errors.message ? (
            <p role="alert" className="text-danger mt-1 text-sm">
              {errors.message.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {/* An anchor, not a submit button: the wa.me link is live in the DOM, so
              it still works if a popup is blocked or JavaScript is mid-hydration. */}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`compose-whatsapp-${intent}`}
            onClick={(e) => {
              const parsed = smartHumanComposeSchema.safeParse(getValues());
              if (!parsed.success) {
                e.preventDefault();
                void trigger();
                return;
              }
              ctaClicked(`compose_${intent}`, parsed.data.role, block.id);
            }}
            className={cn(buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' }))}
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {block.submitLabel}
          </a>
          <CopyButton
            text={body}
            label={c.compose.copyLabel}
            copiedLabel={c.compose.copiedLabel}
            onCopied={() => ctaClicked(`compose_copy_${intent}`, role, block.id)}
          />
          <a
            href={mailtoHref}
            onClick={() => ctaClicked(`compose_email_${intent}`, role, block.id)}
            className={cn(buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' }))}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {c.compose.emailLabel}
          </a>
        </div>

        <p className="text-ink-muted text-sm leading-relaxed">{c.compose.consent}</p>
        <p className="text-ink-muted text-sm">{c.compose.whatsappNumberLine}</p>
      </form>
    </div>
  );
}
