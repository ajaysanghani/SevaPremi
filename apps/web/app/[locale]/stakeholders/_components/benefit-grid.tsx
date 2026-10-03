import { Card, SectionHeader, cn } from '@sevapremi/ui';
import type { StakeholderPage } from '../content/_schema';
import { Icon } from './icon';
import { ACCENT_SOFT } from './accent';

export function BenefitGrid({ data }: { data: StakeholderPage }) {
  return (
    <section aria-labelledby="benefits-heading">
      <SectionHeader title={data.benefits.title} tone={data.accent} headingId="benefits-heading" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.benefits.items.map((b) => (
          <Card key={b.title} interactive={false} className="flex-col gap-3 p-5">
            <span
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-xl',
                ACCENT_SOFT[data.accent],
              )}
            >
              <Icon name={b.icon} className="h-5 w-5" />
            </span>
            <h3 className="font-display text-ink text-base font-semibold tracking-tight">
              {b.title}
            </h3>
            <p className="text-ink-muted text-sm leading-relaxed">{b.body}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
