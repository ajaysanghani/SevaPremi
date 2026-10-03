import { cn } from '@sevapremi/ui';
import type { Accent, FlowNode } from '../content/_schema';
import { ACCENT_RING, ACCENT_SOFT, ACCENT_SOLID, ACCENT_TEXT } from './accent';

// The north-star arc every fix on SevaPremi moves through. Rendered identically
// on every stakeholder page — the active node lights up in the page accent. This
// repeating strip is the visual signature that ties the /s family together.
const FLOW: { node: FlowNode; label: string }[] = [
  { node: 'problem', label: 'Problem' },
  { node: 'ideas', label: 'Ideas' },
  { node: 'template', label: 'Solution Blueprint' },
  { node: 'circle', label: 'Action Circle' },
  { node: 'stakeholders', label: 'Stakeholders' },
  { node: 'progress', label: 'Progress' },
  { node: 'impact', label: 'Impact' },
  { node: 'story', label: 'Story' },
];

export function FlowStrip({ active, accent }: { active: FlowNode; accent: Accent }) {
  return (
    <section
      aria-labelledby="flow-heading"
      className="bg-surface-sunken rounded-3xl px-4 py-8 sm:px-8 sm:py-10"
    >
      <p className="text-ink-muted text-meta font-semibold uppercase tracking-wider">
        Where you fit
      </p>
      <h2
        id="flow-heading"
        className="font-display text-heading sm:text-heading-lg text-ink mt-1 font-bold tracking-tight"
      >
        The north-star flow
      </h2>
      <p className="text-ink-muted mt-2 max-w-2xl text-sm">
        Every fix on SevaPremi moves through the same arc. Here&rsquo;s where you come in.
      </p>

      <ol className="mt-6 flex gap-1.5 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FLOW.map((f, i) => {
          const on = f.node === active;
          return (
            <li key={f.node} className="flex shrink-0 items-center gap-1.5">
              <div
                className={cn(
                  'flex w-[88px] flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center',
                  on ? cn('ring-1', ACCENT_SOFT[accent], ACCENT_RING[accent]) : '',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold',
                    on
                      ? cn(ACCENT_SOLID[accent], 'text-white')
                      : 'bg-surface-raised text-ink-muted ring-border ring-1',
                  )}
                >
                  {i + 1}
                </span>
                <span
                  className={cn(
                    'text-[11px] font-semibold leading-tight',
                    on ? ACCENT_TEXT[accent] : 'text-ink-muted',
                  )}
                >
                  {f.label}
                </span>
              </div>
              {i < FLOW.length - 1 ? (
                <span aria-hidden="true" className="text-ink-muted/40 shrink-0 text-sm">
                  &rarr;
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
