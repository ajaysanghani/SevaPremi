'use client';

import { useActionState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { GitBranch, Loader2 } from 'lucide-react';
import { replicateMission, type ReplicateResult } from './actions';
import { MISSION_SCOPE_LAYERS, MISSION_SCOPE_LAYER_LABELS } from '@/lib/missions/scope-layer';

type Locality = { id: string; name: string; slug: string };

type SourceMission = {
  id: string;
  slug: string;
  name: string;
  scope_layer: string | null;
};

type Props = {
  source: SourceMission;
  localities: Locality[];
};

const SCOPE_OPTIONS = MISSION_SCOPE_LAYERS.map((value) => ({
  value,
  label: MISSION_SCOPE_LAYER_LABELS[value],
}));

const initialState: ReplicateResult | null = null;

const INPUT_BASE =
  'mt-1.5 block w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]';

const INPUT_ERROR =
  'mt-1.5 block w-full rounded-lg border border-red-400 bg-red-50 px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-red-400';

export function MissionReplicateForm({ source, localities }: Props) {
  const params = useParams<{ locale: string }>();
  const router = useRouter();
  const boundAction = replicateMission.bind(null, source.id);
  const [state, formAction, pending] = useActionState(boundAction, initialState);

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
          <GitBranch size={13} aria-hidden="true" />
          Replicate Mission
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Replicate &ldquo;{source.name}&rdquo;
        </h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          Replicating creates a new draft Mission linked back to this one, pre-loaded with its
          Solution Blueprints. Adjust the name and locality for the new context — Action Circles are
          not copied.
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
            defaultValue={source.name}
            placeholder="e.g. Clean Rivers — Rajasthan"
            aria-describedby={fieldError('name') ? 'name-error' : undefined}
            className={fieldError('name') ? INPUT_ERROR : INPUT_BASE}
          />
          {fieldError('name') && (
            <p id="name-error" role="alert" className="mt-1 text-xs text-red-600">
              {fieldError('name')}
            </p>
          )}
        </div>

        {/* Description (optional) */}
        <div>
          <label htmlFor="description_md" className="block text-sm font-medium">
            Description
            <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <textarea
            id="description_md"
            name="description_md"
            rows={3}
            maxLength={5000}
            placeholder="Adapt the description for this new locality or context."
            className={INPUT_BASE}
          />
        </div>

        {/* Scope layer */}
        <div>
          <label htmlFor="scope_layer" className="block text-sm font-medium">
            Geographic scope
            <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">(optional)</span>
          </label>
          <select
            id="scope_layer"
            name="scope_layer"
            defaultValue={source.scope_layer ?? ''}
            className={INPUT_BASE}
          >
            <option value="">Inherit from parent…</option>
            {SCOPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Locality */}
        {localities.length > 0 && (
          <div>
            <label htmlFor="locality_id" className="block text-sm font-medium">
              Locality for this replica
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
            <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
              Sets the geographic anchor for this replica and shapes the auto-generated slug.
            </p>
          </div>
        )}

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
                  — visible to everyone once published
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
                Creating replica…
              </>
            ) : (
              <>
                <GitBranch size={16} aria-hidden="true" />
                Replicate this Mission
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
