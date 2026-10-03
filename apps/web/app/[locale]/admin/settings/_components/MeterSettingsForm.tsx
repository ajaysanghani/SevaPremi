'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Gauge } from 'lucide-react';
import { UpdateMeterSettingsSchema, type UpdateMeterSettings } from '@sevapremi/validators';
import { updateMeterSettings } from '../actions';

type Props = { defaults: UpdateMeterSettings };

function NumberField({
  label,
  id,
  register,
  error,
}: {
  label: string;
  id: keyof UpdateMeterSettings;
  register: ReturnType<typeof useForm<UpdateMeterSettings>>['register'];
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-gray-600">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={0}
        inputMode="numeric"
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-300"
        {...register(id)}
      />
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function MeterSettingsForm({ defaults }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<UpdateMeterSettings>({
    resolver: zodResolver(UpdateMeterSettingsSchema),
    defaultValues: defaults,
  });

  const enabled = watch('enabled');

  function onSubmit(data: UpdateMeterSettings) {
    setSaved(false);
    setServerError(null);
    startTransition(async () => {
      const res = await updateMeterSettings(data);
      if (res.ok) setSaved(true);
      else setServerError(res.error);
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {/* Kill switch */}
      <div className="flex items-start gap-3 rounded-xl border border-[rgb(var(--border))] bg-white p-4">
        <input
          id="enabled"
          type="checkbox"
          className="mt-0.5 h-5 w-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-400"
          {...register('enabled')}
        />
        <label htmlFor="enabled" className="text-sm">
          <span className="font-semibold text-gray-900">Metering enabled</span>
          <span className="mt-0.5 block text-xs text-[rgb(var(--muted-foreground))]">
            Master switch. When off, no page is counted and no one is ever walled. Turn on only
            after a day of shadow-mode sanity.
          </span>
        </label>
      </div>

      {!enabled && (
        <p className="rounded-lg bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          Metering is currently <strong>off</strong> — the limits below are saved but not enforced.
        </p>
      )}

      {/* Guest */}
      <fieldset className="rounded-xl border border-[rgb(var(--border))] bg-white p-4">
        <legend className="px-1 text-sm font-semibold text-gray-900">Guests (not signed in)</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <NumberField
            label="Daily total"
            id="guest_daily"
            register={register}
            error={errors.guest_daily?.message}
          />
          <NumberField
            label="Per page-class"
            id="guest_per_class"
            register={register}
            error={errors.guest_per_class?.message}
          />
        </div>
      </fieldset>

      {/* Registered */}
      <fieldset className="rounded-xl border border-[rgb(var(--border))] bg-white p-4">
        <legend className="px-1 text-sm font-semibold text-gray-900">
          Registered (free account)
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <NumberField
            label="Daily total"
            id="registered_daily"
            register={register}
            error={errors.registered_daily?.message}
          />
          <NumberField
            label="Per page-class"
            id="registered_per_class"
            register={register}
            error={errors.registered_per_class?.message}
          />
        </div>
      </fieldset>

      {/* Paid */}
      <fieldset className="rounded-xl border border-[rgb(var(--border))] bg-white p-4">
        <legend className="px-1 text-sm font-semibold text-gray-900">Paid members (₹365/yr)</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <NumberField
            label="Daily total"
            id="paid_daily"
            register={register}
            error={errors.paid_daily?.message}
          />
          <div className="flex items-end pb-2 text-xs text-[rgb(var(--muted-foreground))]">
            No per-class cap for members.
          </div>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-60"
        >
          <Gauge size={16} aria-hidden="true" />
          {isPending ? 'Saving…' : 'Save settings'}
        </button>
        {saved && (
          <span role="status" className="text-sm font-medium text-emerald-700">
            Saved.
          </span>
        )}
        {serverError && (
          <span role="alert" className="text-sm text-red-600">
            {serverError}
          </span>
        )}
      </div>
    </form>
  );
}
