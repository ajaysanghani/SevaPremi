'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ShieldCheck, Lightbulb } from 'lucide-react';
import {
  FACET_STATUSES,
  EXPERT_ENGAGEMENTS,
  INNOVATOR_STAGES,
  type FacetKind,
} from '@sevapremi/validators';
import { saveProfileFacet } from '../facet-actions';

type InitialFacet = {
  status: string;
  headline: string;
  summary_md: string;
  tags: string[];
  data: Record<string, unknown>;
} | null;

const INPUT =
  'min-h-[44px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[rgb(var(--brand-500))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--brand-500))]';

export function FacetEditorCard({
  targetProfileId,
  locale,
  facetKind,
  initial,
  embedded = false,
  onSaved,
}: {
  targetProfileId: string;
  locale: string;
  facetKind: FacetKind;
  initial: InitialFacet;
  /** When true, drops the outer card chrome + title so it can sit inside an EditPanel. */
  embedded?: boolean;
  /** Called after a successful save (e.g. to close the in-page panel). */
  onSaved?: () => void;
}) {
  const isExpert = facetKind === 'expert';
  const [status, setStatus] = useState(initial?.status ?? 'draft');
  const [headline, setHeadline] = useState(initial?.headline ?? '');
  const [summary, setSummary] = useState(initial?.summary_md ?? '');
  const [tags, setTags] = useState((initial?.tags ?? []).join(', '));
  const [engagement, setEngagement] = useState(
    (initial?.data?.engagement_kind as string) ?? 'pro_bono',
  );
  const [accepting, setAccepting] = useState(initial?.data?.accepting_requests !== false);
  const [venture, setVenture] = useState((initial?.data?.venture_name as string) ?? '');
  const [stage, setStage] = useState((initial?.data?.stage as string) ?? '');
  const [website, setWebsite] = useState((initial?.data?.website as string) ?? '');
  const [demoUrl, setDemoUrl] = useState((initial?.data?.demo_url as string) ?? '');
  const [foundedYear, setFoundedYear] = useState(
    (initial?.data?.founded_year as number | undefined)?.toString() ?? '',
  );
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  const Icon = isExpert ? ShieldCheck : Lightbulb;
  const title = isExpert ? 'Become an Expert' : 'Showcase your Innovation';
  const blurb = isExpert
    ? 'Verify blueprints and guide Action Circles in your domain.'
    : 'Put the technology behind solutions in front of the people deploying them.';

  function onSave() {
    setMsg(null);
    const tagList = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const data = isExpert
      ? { engagement_kind: engagement, accepting_requests: accepting }
      : {
          venture_name: venture || undefined,
          stage: stage || undefined,
          website: website || undefined,
          demo_url: demoUrl || undefined,
          founded_year: foundedYear ? Number(foundedYear) : undefined,
        };
    const input = {
      facet_kind: facetKind,
      status,
      headline: headline || undefined,
      summary_md: summary || undefined,
      tags: tagList,
      links: {},
      data,
    };
    startTransition(async () => {
      const res = await saveProfileFacet(targetProfileId, input, locale);
      if (res.ok) {
        setMsg({ ok: true, text: 'Saved' });
        router.refresh();
        onSaved?.();
      } else {
        setMsg({ ok: false, text: res.error });
      }
    });
  }

  return (
    <div
      className={
        embedded
          ? 'flex flex-col'
          : 'flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5'
      }
    >
      {!embedded && (
        <>
          <h3 className="text-sevapremi-ink flex items-center gap-2 text-sm font-semibold">
            <Icon className="text-saffron-700 h-5 w-5" aria-hidden="true" />
            {title}
          </h3>
          <p className="mt-1 text-xs text-gray-500">{blurb}</p>
        </>
      )}

      <div className={embedded ? 'space-y-2' : 'mt-3 space-y-2'}>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-600">Headline</span>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className={INPUT}
            maxLength={200}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-600">
            {isExpert ? 'Bio' : 'Technology summary'}
          </span>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            maxLength={5000}
            className={INPUT}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-600">
            {isExpert ? 'Domains' : 'Sectors'} (comma-separated)
          </span>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className={INPUT}
          />
        </label>

        {isExpert ? (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Engagement</span>
              <select
                value={engagement}
                onChange={(e) => setEngagement(e.target.value)}
                className={INPUT}
              >
                {EXPERT_ENGAGEMENTS.map((e) => (
                  <option key={e} value={e}>
                    {e.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={accepting}
                onChange={(e) => setAccepting(e.target.checked)}
                className="h-5 w-5"
              />
              Accepting requests
            </label>
          </>
        ) : (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Venture name</span>
              <input
                type="text"
                value={venture}
                onChange={(e) => setVenture(e.target.value)}
                className={INPUT}
                maxLength={200}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Stage</span>
              <select value={stage} onChange={(e) => setStage(e.target.value)} className={INPUT}>
                <option value="">—</option>
                {INNOVATOR_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Website</span>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className={INPUT}
                placeholder="https://"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Demo URL</span>
              <input
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                className={INPUT}
                placeholder="https://"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Founded year</span>
              <input
                type="number"
                value={foundedYear}
                onChange={(e) => setFoundedYear(e.target.value)}
                className={INPUT}
                min={1900}
                max={2100}
              />
            </label>
          </>
        )}

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-600">Visibility</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={INPUT}>
            {FACET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'listed' ? 'Listed publicly' : s === 'hidden' ? 'Hidden' : 'Draft'}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-auto flex items-center gap-3 pt-4">
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="inline-flex min-h-[44px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-60"
        >
          {pending ? 'Saving…' : initial ? 'Save changes' : 'Create profile'}
        </button>
        {msg && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${msg.ok ? 'text-green-700' : 'text-red-600'}`}
          >
            {msg.ok && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            {msg.text}
          </span>
        )}
      </div>
    </div>
  );
}
