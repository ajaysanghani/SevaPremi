'use client';

import { Check } from 'lucide-react';
import { cn } from '@sevapremi/ui';
import { ROLE_COPY, kidsZeroMobilePhone as c } from '../content';
import { useRole } from './RoleContext';

/**
 * "I am a… Parent / Teacher / Community leader / Youth mentor / NGO".
 *
 * Plain buttons in a labelled group — tab to reach them, Enter or Space to
 * choose, `aria-pressed` announces which one is active. The choice swaps the
 * CTA labels, the sticky bar, the coaching copy and the WhatsApp prefill.
 */
export function RoleChooser() {
  const { role, setRole } = useRole();

  return (
    <div className="print:hidden">
      <p id="role-chooser-legend" className="text-ink-muted text-meta font-semibold">
        {c.roleChooser.legend}
      </p>
      <div role="group" aria-labelledby="role-chooser-legend" className="mt-2 flex flex-wrap gap-2">
        {ROLE_COPY.map((r) => {
          const active = r.key === role;
          return (
            <button
              key={r.key}
              type="button"
              aria-pressed={active}
              onClick={() => setRole(r.key)}
              className={cn(
                'focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                active
                  ? 'bg-sevapremi-indigoDeep text-white'
                  : 'bg-surface-raised text-ink ring-border hover:bg-sevapremi-indigoDeep/5 ring-1',
              )}
            >
              {active ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
              {r.chip}
            </button>
          );
        })}
      </div>
      <p className="text-ink-muted mt-2 text-sm">{c.roleChooser.hint}</p>
    </div>
  );
}
