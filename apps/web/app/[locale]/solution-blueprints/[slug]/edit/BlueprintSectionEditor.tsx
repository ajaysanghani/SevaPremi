'use client';

import { useState, useTransition } from 'react';
import { Check, Lock } from 'lucide-react';
import {
  BLUEPRINT_OUTLINE,
  BLUEPRINT_LAYERS,
  BLUEPRINT_LAYER_LABELS,
  BLUEPRINT_SECTION_STATUSES,
  type BlueprintOutlineSection,
  type BlueprintSectionStatus,
} from '@sevapremi/validators';
import { saveSection } from './actions';

type InitialSection = { body_md: string; status: string; data: Record<string, unknown> };

type Props = {
  blueprintContentId: string;
  slug: string;
  locale: string;
  initial: Record<string, InitialSection>;
};

const STATUS_LABELS: Record<BlueprintSectionStatus, string> = {
  empty: 'Empty',
  needs_input: 'Needs input',
  complete: 'Complete',
};

export function BlueprintSectionEditor({ blueprintContentId, slug, locale, initial }: Props) {
  return (
    <div className="space-y-10">
      {BLUEPRINT_LAYERS.map((layer) => (
        <section key={layer} aria-labelledby={`layer-${layer}`}>
          <h2
            id={`layer-${layer}`}
            className="text-saffron-700 mb-3 text-xs font-semibold uppercase tracking-wider"
          >
            {BLUEPRINT_LAYER_LABELS[layer]}
          </h2>
          <div className="space-y-4">
            {BLUEPRINT_OUTLINE.filter((s) => s.layer === layer).map((node) => (
              <SectionRow
                key={node.key}
                node={node}
                position={BLUEPRINT_OUTLINE.findIndex((s) => s.key === node.key)}
                blueprintContentId={blueprintContentId}
                slug={slug}
                locale={locale}
                initial={initial[node.key]}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function SectionRow({
  node,
  position,
  blueprintContentId,
  slug,
  locale,
  initial,
}: {
  node: BlueprintOutlineSection;
  position: number;
  blueprintContentId: string;
  slug: string;
  locale: string;
  initial?: InitialSection;
}) {
  const [body, setBody] = useState(initial?.body_md ?? '');
  const [status, setStatus] = useState<BlueprintSectionStatus>(
    (initial?.status as BlueprintSectionStatus) ?? 'needs_input',
  );
  const [ref, setRef] = useState((initial?.data?.ref as string | undefined) ?? '');
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fieldId = `section-${node.key}`;
  const isRefBlock = node.block === 'reference' || node.block === 'asset';

  function onSave() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await saveSection(
        {
          blueprint_content_id: blueprintContentId,
          section_key: node.key,
          block_kind: node.block,
          body_md: body,
          data: isRefBlock && ref.trim() ? { ref: ref.trim() } : {},
          status,
          position,
        },
        slug,
        locale,
      );
      if (res.ok) setSaved(true);
      else setError(res.error);
    });
  }

  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <label htmlFor={fieldId} className="text-sm font-semibold text-gray-800">
          {node.title}
        </label>
        {!node.free && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Premium
          </span>
        )}
      </div>
      <p className="mb-2 text-xs text-gray-500">{node.blurb}</p>

      <textarea
        id={fieldId}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        maxLength={50000}
        placeholder={`${node.title}…`}
        className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />

      {isRefBlock && (
        <label className="mt-2 block">
          <span className="mb-1 block text-xs font-medium text-gray-600">
            {node.block === 'asset'
              ? 'Media URL or storage key'
              : `Reference (${node.reference ?? 'entity'} slug or id)`}
          </span>
          <input
            type="text"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </label>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-600">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as BlueprintSectionStatus)}
            className="min-h-[36px] rounded-md border border-gray-200 px-2 py-1 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {BLUEPRINT_SECTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Save section'}
        </button>
        {saved && !pending && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Saved
          </span>
        )}
        {error && <span className="text-xs font-medium text-red-600">{error}</span>}
      </div>
    </div>
  );
}
