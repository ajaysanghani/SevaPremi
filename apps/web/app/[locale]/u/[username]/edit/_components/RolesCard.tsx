'use client';

import { useState, useTransition } from 'react';
import { Check } from 'lucide-react';
import { HelpAnchor } from '@sevapremi/ui';
import { saveProfile } from '../actions';

export type PersonaDefinition = {
  slug: string;
  label: string;
  description: string | null;
  helpSlug: string | null;
};

type Props = {
  locale: string;
  personaDefs: PersonaDefinition[];
  initialPersonas: string[];
  initialDefaultPersona: string | null;
  targetProfileId?: string;
};

export function RolesCard({
  locale,
  personaDefs,
  initialPersonas,
  initialDefaultPersona,
  targetProfileId,
}: Props) {
  const [personas, setPersonas] = useState<string[]>(
    initialPersonas.length > 0 ? initialPersonas : ['sevapremi'],
  );
  const [defaultPersona, setDefaultPersona] = useState<string>(
    initialDefaultPersona ?? 'sevapremi',
  );
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function togglePersona(slug: string) {
    setPersonas((prev) => {
      if (prev.includes(slug)) {
        const next = prev.filter((p) => p !== slug);
        if (next.length === 0) return prev; // keep at least one
        if (defaultPersona === slug) setDefaultPersona(next[0] ?? 'sevapremi');
        return next;
      }
      return [...prev, slug];
    });
  }

  function handleSave() {
    startTransition(async () => {
      setError(null);
      setSaved(false);
      const result = await saveProfile(
        locale,
        { personas, defaultPersona, bio: undefined, tagline: undefined },
        targetProfileId,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    });
  }

  return (
    <section
      aria-labelledby="roles-heading"
      className="bg-surface border-border rounded-2xl border p-6"
    >
      <h2 id="roles-heading" className="text-ink text-base font-semibold">
        Your roles
      </h2>
      <p className="text-ink-muted mt-1 text-sm">
        Roles shape which actions you see across SevaPremi. Every member starts as a SevaPremi.
      </p>

      <div className="mt-4 space-y-2">
        {personaDefs.map((def) => {
          const isSelected = personas.includes(def.slug);
          const isDefault = def.slug === defaultPersona;
          return (
            <label
              key={def.slug}
              className={[
                'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition',
                isSelected
                  ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/30'
                  : 'hover:border-ink-muted border-border',
              ].join(' ')}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={isSelected}
                onChange={() => togglePersona(def.slug)}
              />
              <span
                className={[
                  'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-2 transition',
                  isSelected
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-ink-muted bg-transparent',
                ].join(' ')}
                aria-hidden="true"
              >
                {isSelected && <Check size={12} strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ink font-medium">
                  <HelpAnchor slug={def.helpSlug ?? `persona-${def.slug}`}>{def.label}</HelpAnchor>
                  {isDefault && (
                    <span className="text-ink-muted bg-surface-sunken ml-2 rounded-full px-2 py-0.5 text-xs font-normal">
                      primary
                    </span>
                  )}
                </p>
                {def.description && (
                  <p className="text-ink-muted mt-0.5 text-sm">{def.description}</p>
                )}
                {/* Set as primary when selected and not already default */}
                {isSelected && !isDefault && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setDefaultPersona(def.slug);
                    }}
                    className="text-ink-muted mt-1 text-xs underline-offset-2 hover:underline"
                  >
                    Set as primary
                  </button>
                )}
              </div>
            </label>
          );
        })}
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={pending}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center rounded-full px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Save roles'}
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-green-700 dark:text-green-400">
            <Check size={14} strokeWidth={3} aria-hidden="true" />
            Saved
          </span>
        )}
      </div>
    </section>
  );
}
