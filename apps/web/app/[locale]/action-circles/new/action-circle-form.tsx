'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader2, Target } from 'lucide-react';
import { createActionCircle, type CreateCircleResult } from './actions';

type Locality = { id: string; name: string; slug: string };
type AnchorSolution = { id: string; slug: string; title: string };
type PrimaryProblem = { id: string; slug: string; title: string };
type AnchorMission = { id: string; name: string };

type Props = {
  localities: Locality[];
  anchorSolution: AnchorSolution | null;
  primaryProblem?: PrimaryProblem | null;
  anchorMission?: AnchorMission | null;
};

const initialState: CreateCircleResult | null = null;

export function ActionCircleForm({
  localities,
  anchorSolution,
  primaryProblem,
  anchorMission,
}: Props) {
  const params = useParams<{ locale: string }>();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createActionCircle, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      router.push(`/${params.locale}/action-circles/${state.slug}`);
    }
  }, [state, params.locale, router]);

  const fieldError = (field: string) =>
    state && !state.ok && state.field === field ? state.error : undefined;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
          Action Circles
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Start an Action Circle</h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          You'll be the founding SevaLeader.
          {anchorSolution
            ? ` This circle will run the "${anchorSolution.title}" template.`
            : ' Anchor it to a Solution Blueprint now or add one later.'}
        </p>
      </header>

      <form ref={formRef} action={formAction} className="space-y-6">
        {/* Hidden anchor solution if pre-filled */}
        {anchorSolution && (
          <input type="hidden" name="anchor_solution_id" value={anchorSolution.id} />
        )}

        {/* Hidden problem link if arriving from a problem */}
        {primaryProblem && <input type="hidden" name="problem_id" value={primaryProblem.id} />}

        {/* Hidden mission link if arriving from a blueprint that anchors a mission */}
        {anchorMission && <input type="hidden" name="mission_id" value={anchorMission.id} />}

        {anchorMission && (
          <div className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm">
            <span className="font-medium">Part of mission: </span>
            <span className="text-[rgb(var(--muted-foreground))]">{anchorMission.name}</span>
          </div>
        )}

        {primaryProblem && (
          <div className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm">
            <span className="font-medium">Solving: </span>
            <span className="text-[rgb(var(--muted-foreground))]">{primaryProblem.title}</span>
          </div>
        )}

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
            Circle name <span aria-hidden="true">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={3}
            maxLength={200}
            autoComplete="off"
            placeholder="e.g. Auroville Rainwater Collective"
            aria-describedby={fieldError('name') ? 'name-error' : undefined}
            className={[
              'mt-1.5 block w-full rounded-lg border px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]',
              fieldError('name')
                ? 'border-red-400 bg-red-50'
                : 'border-[rgb(var(--border))] bg-[rgb(var(--card))]',
            ].join(' ')}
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
            placeholder="What problem are you solving, and how will this circle work?"
            className="mt-1.5 block w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
          />
        </div>

        {/* Locality */}
        {localities.length > 0 && (
          <div>
            <label htmlFor="locality_id" className="block text-sm font-medium">
              Locality
              <span className="ml-1 font-normal text-[rgb(var(--muted-foreground))]">
                (optional)
              </span>
            </label>
            <select
              id="locality_id"
              name="locality_id"
              defaultValue=""
              className="mt-1.5 block w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
            >
              <option value="">Select a locality…</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Anchor solution display (read-only if pre-filled, else informational) */}
        {anchorSolution && (
          <div className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm">
            <span className="font-medium">Anchored template: </span>
            <span className="text-[rgb(var(--muted-foreground))]">{anchorSolution.title}</span>
          </div>
        )}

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
                Starting…
              </>
            ) : (
              <>
                <Target size={16} aria-hidden="true" />
                Start this circle
              </>
            )}
          </button>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">
            You become a SevaLeader on creation.
          </p>
        </div>
      </form>
    </div>
  );
}
