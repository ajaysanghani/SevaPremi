import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './lib/cn';

/**
 * The tick-bar + Fraunces display heading + subtitle pattern used by every
 * homepage section. Distinct from <HubSectionHeader> (which is title + count +
 * view-all). The `title` is a node so callers can wrap it in <HelpAnchor>.
 * `action` is the §6.2 right-aligned "See all (N)" text-link slot.
 */
const tickVariants = cva('h-6 w-1.5 shrink-0 rounded-full', {
  variants: {
    tone: {
      primary: 'bg-brand-600',
      terracotta: 'bg-sevapremi-terracotta',
      saffron: 'bg-sevapremi-saffronRule',
      indigo: 'bg-sevapremi-indigoDeep',
      success: 'bg-success',
    },
  },
  defaultVariants: { tone: 'primary' },
});

export type SectionHeaderProps = VariantProps<typeof tickVariants> & {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Right-aligned in the heading row — a quiet "See all (N)" text link. */
  action?: React.ReactNode;
  headingId?: string;
  className?: string;
};

export function SectionHeader({
  title,
  subtitle,
  action,
  tone,
  headingId,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('mb-5 min-w-0', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={tickVariants({ tone })} aria-hidden="true" />
          <h2
            id={headingId}
            className="font-display text-heading sm:text-heading-lg text-ink min-w-0 font-bold tracking-tight"
          >
            {title}
          </h2>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {subtitle ? <p className="text-ink-muted mt-2 text-sm">{subtitle}</p> : null}
    </div>
  );
}
