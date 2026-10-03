'use client';

import { useActionState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Flame, Loader2 } from 'lucide-react';
import { createMission, type CreateMissionResult } from './actions';
import { MISSION_SCOPE_LAYERS, MISSION_SCOPE_LAYER_LABELS } from '@/lib/missions/scope-layer';

type Locality = { id: string; name: string; slug: string };

type Props = {
  localities: Locality[];
};

const SCOPE_OPTIONS = MISSION_SCOPE_LAYERS.map((value) => ({
  value,
  label: MISSION_SCOPE_LAYER_LABELS[value],
}));

const INITIATOR_OPTIONS = [
  { value: 'govt_body', label: 'Government body' },
  { value: 'ngo', label: 'NGO / civil society' },
  { value: 'individual', label: 'Individual (citizen-led)' },
  { value: 'corporate', label: 'Corporate / startup' },
  { value: 'school', label: 'Academic institution' },
  { value: 'other', label: 'Other' },
];

const initialState: CreateMissionResult | null = null;

const INPUT_BASE =
  'mt-1.5 block w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]';

const INPUT_ERROR =
  'mt-1.5 block w-full rounded-lg border border-red-400 bg-red-50 px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-red-400';

export function MissionCreateForm({ localities }: Props) {
  const params = useParams<{ locale: string }>();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createMission, initialState);

  useEffect(() => {
    if (state?.ok) {
      router.push(`/${params.locale}/missions/${state.slug}`);
    }
  }, [state, params.locale, router]);

  const fieldError = (field: string) =>
    state && !state.ok && state.field === field ? state.error : undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
          <Flame size={13} aria-hidden="true" />
          Missions
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Propose a Mission</h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          A Mission is the strategic parent of one or more Action Circles — a state-wide or national
          programme anchored to verified Solution Blueprints. You become the Mission owner on
          creation.
        </p>
      </header>

      <form action={formAction} className="space-y-6" noValidate>
        {/* General error */}
        {state && !state.ok && !state.field && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {state.error}
          </p>
        )}

        {/* Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium">
            Mission name <span aria-hidden="true">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={3}
            maxLength={200}
            autoComplete="off"
            placeholder="e.g. Clean Rivers — Karnataka State"
            aria-describedby={fieldError('name') ? 'name-error' : undefined}
            className={fieldError('name') ? INPUT_ERROR : INPUT_BASE}
          />
          {fieldError('name') && (
            <p id="name-error" role="alert" className="mt-1 text-xs text-red-600">
              {fieldError('name')}
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description_md" className="block text-sm font-medium">
            Description
            <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <textarea
            id="description_md"
            name="description_md"
            rows={4}
            maxLength={5000}
            placeholder="Summarise the problem this Mission addresses and the strategy for solving it."
            className={INPUT_BASE}
          />
        </div>

        {/* Goal */}
        <div>
          <label htmlFor="goal_md" className="block text-sm font-medium">
            Goal
            <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <textarea
            id="goal_md"
            name="goal_md"
            rows={3}
            maxLength={5000}
            placeholder="What does success look like? Include measurable outcomes if possible."
            className={INPUT_BASE}
          />
        </div>

        {/* Scope layer + Initiator kind — 2-col on sm+ */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="scope_layer" className="block text-sm font-medium">
              Geographic scope
              <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">
                (optional)
              </span>
            </label>
            <select id="scope_layer" name="scope_layer" defaultValue="" className={INPUT_BASE}>
              <option value="">Select…</option>
              {SCOPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="initiator_kind" className="block text-sm font-medium">
              Who is running it
              <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">
                (optional)
              </span>
            </label>
            <select
              id="initiator_kind"
              name="initiator_kind"
              defaultValue=""
              className={INPUT_BASE}
            >
              <option value="">Select…</option>
              {INITIATOR_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Locality */}
        {localities.length > 0 && (
          <div>
            <label htmlFor="locality_id" className="block text-sm font-medium">
              Primary locality
              <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">
                (optional)
              </span>
            </label>
            <select id="locality_id" name="locality_id" defaultValue="" className={INPUT_BASE}>
              <option value="">Select a locality…</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Target end date */}
        <div>
          <label htmlFor="target_end_at" className="block text-sm font-medium">
            Target completion date
            <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <input
            id="target_end_at"
            name="target_end_at"
            type="date"
            className={INPUT_BASE}
            aria-describedby="target-end-hint"
          />
          <p id="target-end-hint" className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
            Leave blank if ongoing.
          </p>
        </div>

        {/* Visibility */}
        <fieldset>
          <legend className="block text-sm font-medium">Visibility</legend>
          <div className="mt-2 space-y-2">
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="radio"
                name="visibility"
                value="public"
                defaultChecked
                className="mt-0.5 h-4 w-4 accent-[rgb(var(--brand-600))]"
              />
              <span>
                <span className="font-medium">Public</span>
                <span className="ml-1 text-[rgb(var(--muted-foreground))]">
                  — visible to everyone; circles can join organically
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="radio"
                name="visibility"
                value="invited"
                className="mt-0.5 h-4 w-4 accent-[rgb(var(--brand-600))]"
              />
              <span>
                <span className="font-medium">Invited only</span>
                <span className="ml-1 text-[rgb(var(--muted-foreground))]">
                  — hidden from the directory; circles join by invite
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        {/* Submit */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[rgb(var(--brand-600))] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-60"
          >
            {pending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Creating…
              </>
            ) : (
              <>
                <Flame size={16} aria-hidden="true" />
                Propose this Mission
              </>
            )}
          </button>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">
            Saved as a draft — publish from the admin panel.
          </p>
        </div>
      </form>
    </div>
  );
}
