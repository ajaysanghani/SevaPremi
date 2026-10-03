import { getTranslations } from 'next-intl/server';
import { HelpAnchor, SectionHeader } from '@sevapremi/ui';
import { HomeCarouselCard } from './HomeCarouselCard';
import { HomeCarouselRail } from './HomeCarouselClient';
import { getCarouselStatLabels, SeeAllLink } from './home-shared';
import type { ProblemCard } from '@/lib/home-carousels';

const HEADING_ID = 'carousel-problems-heading';

/**
 * "Problems pulse" — the problems rail on the unit-card contract (§6.1):
 * category + severity chips, ShieldCheck verify count in the fact line (§5.2),
 * "See all problems (N)" as a text link in the header (§6.2).
 */
export async function ProblemsPulse({
  items,
  totalCount,
  locale,
}: {
  items: ProblemCard[];
  totalCount?: number;
  locale: string;
}) {
  if (items.length < 3) return null;

  const t = await getTranslations({ locale, namespace: 'homeV3.carousels.problems' });
  const tCarousel = await getTranslations({ locale, namespace: 'homeV3.carousel' });
  const labels = await getCarouselStatLabels(locale);

  const cards = items.map((card, i) => (
    <HomeCarouselCard
      key={card.id}
      kind="problem"
      card={card}
      index={i}
      locale={locale}
      ctaLabel={t('cardCta')}
      labels={labels}
    />
  ));

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="bg-surface overflow-x-hidden px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          tone="primary"
          headingId={HEADING_ID}
          title={<HelpAnchor slug="problem">{t('title')}</HelpAnchor>}
          subtitle={t('subtitle')}
          action={<SeeAllLink href="/problems" label={t('browseAll')} count={totalCount} />}
        />

        {/* §6.2: a rail needs ≥4 items — below that, a static grid. */}
        {items.length >= 4 ? (
          <HomeCarouselRail
            kind="problem"
            locale={locale}
            listLabelledBy={HEADING_ID}
            prevLabel={`${tCarousel('prev')} Problems`}
            nextLabel={`${tCarousel('next')} Problems`}
          >
            {cards}
          </HomeCarouselRail>
        ) : (
          <ul
            role="list"
            aria-labelledby={HEADING_ID}
            className="grid gap-4 sm:grid-cols-3 [&>li]:w-auto"
          >
            {cards}
          </ul>
        )}
      </div>
    </section>
  );
}
