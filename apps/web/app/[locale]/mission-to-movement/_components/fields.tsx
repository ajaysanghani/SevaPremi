'use client';

import type { ReactNode } from 'react';
import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';
import { cn } from '@sevapremi/ui';

const CONTROL =
  'bg-surface-raised ring-ink-muted/50 focus:ring-brand-600 w-full rounded-lg px-4 py-3 text-base ring-1 focus:outline-none focus:ring-2 aria-[invalid=true]:ring-danger';

type Base = { label: string; field: UseFormRegisterReturn; error?: FieldError; hint?: string };

function Shell({
  id,
  label,
  error,
  hint,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-ink mb-1.5 block text-base font-semibold">
        {label}
        {required ? <span className="text-ink-muted font-normal"> (required)</span> : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-ink-muted mb-2 text-sm">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-700">
          {error.message}
        </p>
      ) : null}
    </div>
  );
}

const aria = (id: string, error?: FieldError, hint?: string) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby':
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

export function TextField({
  label,
  field,
  error,
  hint,
  required,
  ...input
}: Base & {
  required?: boolean;
  type?: string;
  autoComplete?: string;
  inputMode?: 'tel' | 'email';
}) {
  const id = `mission-${field.name}`;
  return (
    <Shell {...{ id, label, error, hint, required }}>
      <input
        type="text"
        aria-required={required}
        className={CONTROL}
        {...input}
        {...aria(id, error, hint)}
        {...field}
      />
    </Shell>
  );
}

export function TextArea({ label, field, error, hint, rows = 3 }: Base & { rows?: number }) {
  const id = `mission-${field.name}`;
  return (
    <Shell {...{ id, label, error, hint }}>
      <textarea rows={rows} className={CONTROL} {...aria(id, error, hint)} {...field} />
    </Shell>
  );
}

export function SelectField({
  label,
  field,
  error,
  options,
  placeholder,
}: Base & { options: readonly string[]; placeholder: string }) {
  const id = `mission-${field.name}`;
  return (
    <Shell {...{ id, label, error }}>
      <select className={cn(CONTROL, 'min-h-[50px]')} {...aria(id, error)} {...field}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </Shell>
  );
}

/** Radio buttons or checkboxes shown as tappable pills. */
export function ChoiceGroup({
  legend,
  hint,
  type,
  options,
  field,
}: {
  legend: string;
  hint?: string;
  type: 'radio' | 'checkbox';
  options: readonly string[];
  field: UseFormRegisterReturn;
}) {
  return (
    <fieldset>
      <legend className="text-ink mb-1.5 text-base font-semibold">{legend}</legend>
      {hint ? <p className="text-ink-muted mb-2 text-sm">{hint}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="ring-ink-muted/50 bg-surface-raised text-ink has-[:checked]:bg-brand-700 has-[:checked]:ring-brand-700 has-[:focus-visible]:outline-ring flex min-h-[44px] cursor-pointer items-center rounded-full px-4 text-sm ring-1 has-[:checked]:font-semibold has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
          >
            <input type={type} value={option} className="sr-only" {...field} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CheckField({
  field,
  error,
  children,
}: {
  field: UseFormRegisterReturn;
  error?: FieldError;
  children: ReactNode;
}) {
  const id = `mission-${field.name}`;
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          className="accent-brand-700 mt-0.5 h-6 w-6 shrink-0"
          {...aria(id, error)}
          {...field}
        />
        <label htmlFor={id} className="text-ink text-base leading-relaxed">
          {children}
        </label>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-700">
          {error.message}
        </p>
      ) : null}
    </div>
  );
}
