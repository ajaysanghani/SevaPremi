import { ArrowRight, ChevronLeft, MessageCircle } from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { waContactUrl } from '@/lib/constants';
import type { StakeholderPage } from '../content/_schema';
import { Icon } from './icon';
import { ACCENT_RING, ACCENT_SOFT, ACCENT_TEXT } from './accent';

export function StakeholderHero({ data }: { data: StakeholderPage }) {
  const { accent } = data;
  return (
    <section className="border-border bg-surface border-b">
      <div className="mx-auto max-w-5xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        <Link
          href="/stakeholders"
          className="text-ink-muted hover:text-ink text-meta inline-flex items-center gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          All roles
        </Link>

        <div className="mt-6 flex flex-col gap-6 sm:mt-8">
          <span
            className={cn(
              'text-meta inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 font-semibold ring-1',
              ACCENT_SOFT[accent],
              ACCENT_RING[accent],
            )}
          >
            <Icon name={data.icon} className="h-4 w-4" />
            {data.eyebrow}
          </span>

          <h1 className="font-display text-display sm:text-display-lg text-ink max-w-3xl font-bold tracking-tight">
            {data.headline.pre}
            {data.headline.accent ? (
              <span className={ACCENT_TEXT[accent]}>{data.headline.accent}</span>
            ) : null}
            {data.headline.post}
          </h1>

          <p className="text-ink-muted text-subhead max-w-2xl leading-relaxed">{data.lede}</p>

          <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={waContactUrl(data.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'solid', tone: 'success', size: 'lg' })}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Message us on WhatsApp
            </a>
            <Link
              href={data.primaryCta.href}
              className={buttonVariants({ variant: 'outline', tone: accent, size: 'lg' })}
            >
              {data.primaryCta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
