import { Card, SectionHeader, cn } from '@sevapremi/ui';
import type { StakeholderPage } from '../content/_schema';
import { Icon } from './icon';
import { ACCENT_SOFT } from './accent';

export function ParticipateSteps({ data }: { data: StakeholderPage }) {
  return (
    <section aria-labelledby="participate-heading">
      <SectionHeader
        title={data.participate.title}
        tone={data.accent}
        headingId="participate-heading"
      />
      <ol className="grid gap-4 sm:grid-cols-2">
        {data.participate.steps.map((step, i) => (
          <li key={step.title}>
            <Card interactive={false} className="items-start gap-4 p-5">
              <span
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  ACCENT_SOFT[data.accent],
                )}
              >
                <Icon name={step.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-ink-muted/70 text-meta font-semibold tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display text-ink text-base font-semibold tracking-tight">
                    {step.title}
                  </h3>
                </div>
                <p className="text-ink-muted mt-1 text-sm leading-relaxed">{step.body}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}
