'use client';

import { Check, ChevronRight } from 'lucide-react';
import type { PersonaKey } from '@sevapremi/validators';
import { INTENT_OPTIONS } from './_welcome-constants';

type Props = {
  selectedPersonas: PersonaKey[];
  onToggle: (persona: PersonaKey) => void;
  onClear: () => void;
  onNext: () => void;
};

export function WelcomeStepIntent({ selectedPersonas, onToggle, onClear, onNext }: Props) {
  const exploring = selectedPersonas.length === 0;

  return (
    <div className="w-full max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold text-neutral-900">How do you want to help?</h1>
      <p className="mb-1 text-neutral-600">
        Pick what fits — you can be more than one, and change it anytime.
      </p>
      <p className="mb-6 text-xs text-neutral-400">
        This shapes the actions SevaPremi suggests for you.
      </p>

      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {INTENT_OPTIONS.map((opt) => {
          const selected =
            opt.persona === null ? exploring : selectedPersonas.includes(opt.persona);
          const Icon = opt.icon;
          return (
            <button
              key={opt.key}
              type="button"
              aria-pressed={selected}
              onClick={() => (opt.persona === null ? onClear() : onToggle(opt.persona))}
              className={[
                'flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all',
                selected
                  ? 'border-brand-600 bg-brand-50'
                  : 'border-neutral-200 bg-white hover:border-neutral-300',
              ].join(' ')}
            >
              <span
                className={[
                  'mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl',
                  selected ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-neutral-600',
                ].join(' ')}
              >
                <Icon size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-semibold text-neutral-900">
                  {opt.title}
                  {selected && opt.persona !== null && (
                    <Check
                      size={14}
                      strokeWidth={3}
                      className="text-brand-600"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="mt-0.5 block text-sm text-neutral-600">{opt.blurb}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onNext}
          className="bg-brand-600 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white"
        >
          Continue
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
