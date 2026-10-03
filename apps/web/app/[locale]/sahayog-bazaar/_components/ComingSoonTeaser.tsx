import { getTranslations } from 'next-intl/server';
import { buttonVariants, SectionHeader } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { WaitlistForm } from '@/components/waitlist-form';
import { SahayogBazaarSamples } from './Samples';

/**
 * The "opening soon" first impression — shown by /sahayog-bazaar until real active
 * products exist (then the page renders the live ProductGrid instead). No
 * FilterRail / PageLocationBar (nothing to filter or deliver yet): a civic
 * notify-me hero + an honest taste of what's coming. Fulfilment stays invisible.
 */
export async function ComingSoonTeaser({ locale }: { locale: string; activeKind?: string }) {
  const t = await getTranslations({ locale, namespace: 'comingSoon.sevashop' });

  return (
    <main className="bg-surface pb-20">
      <header className="border-border bg-surface border-b">
        <div className="mx-auto max-w-2xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
          <h1 className="text-ink font-display text-title sm:text-title-lg font-bold tracking-tight">
            {t('title')}
          </h1>
          <p className="text-ink-muted mt-3 max-w-xl text-base leading-relaxed">{t('body')}</p>

          <section
            aria-labelledby="sevashop-notify-heading"
            className="bg-surface-sunken border-border mt-6 rounded-2xl border p-5"
          >
            <h2 id="sevashop-notify-heading" className="text-ink text-sm font-semibold">
              {t('waitlistHeading')}
            </h2>
            <p className="text-ink-muted mt-1 text-sm leading-relaxed">{t('waitlistBody')}</p>
            <div className="mt-4">
              <WaitlistForm topic="sevashop" />
            </div>
          </section>

          <Link
            href="/sahayog-bazaar/sell"
            className={`${buttonVariants({ variant: 'link', tone: 'primary', size: 'sm' })} mt-3`}
          >
            Sell on Sahayog Bazaar instead →
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <SectionHeader title={t('samplesHeading')} subtitle={t('samplesIntro')} />
        <SahayogBazaarSamples />
      </div>
    </main>
  );
}
