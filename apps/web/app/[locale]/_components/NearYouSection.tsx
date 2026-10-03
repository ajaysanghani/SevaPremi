import { getTranslations } from 'next-intl/server';
import { SectionHeader } from '@sevapremi/ui';
import { HomeCarouselCard } from './HomeCarouselCard';
import { getCarouselStatLabels, SeeAllLink } from './home-shared';
import { HomeCarouselRail } from './HomeCarouselClient';
import type { ProblemCard, EventCard, StoryCard } from '@/lib/home-carousels';

type MixedItem =
  | { kind: 'event'; card: EventCard }
  | { kind: 'problem'; card: ProblemCard }
  | { kind: 'story'; card: StoryCard };

const HEADING_ID = 'near-you-heading';

/**
 * "Near you now" — the next 2 milans + top 2 problems + 1 story as one mixed
 * rail on the unit-card contract (§6.1). The page is ISR-cached (no viewer
 * locality at render time), so it always renders the Pan-India fallback with
 * the §8.2 coached note inviting the visitor to pick their locality.
 */
export async function NearYouSection({
  events,
  problems,
  stories,
  locale,
}: {
  events: EventCard[];
  problems: ProblemCard[];
  stories: StoryCard[];
  locale: string;
}) {
  const items: MixedItem[] = [
    ...events.slice(0, 2).map((card) => ({ kind: 'event', card }) as const),
    ...problems.slice(0, 2).map((card) => ({ kind: 'problem', card }) as const),
    ...stories.slice(0, 1).map((card) => ({ kind: 'story', card }) as const),
  ];

  // §6.2: a rail needs ≥4 items; with fewer the section earns nothing.
  if (items.length < 4) return null;

  const t = await getTranslations({ locale, namespace: 'homeV3.nearYou' });
  const tCarousel = await getTranslations({ locale, namespace: 'homeV3.carousel' });
  const tProblems = await getTranslations({ locale, namespace: 'homeV3.carousels.problems' });
  const labels = await getCarouselStatLabels(locale);

  return (
    <section
      id="near-you"
      aria-labelledby={HEADING_ID}
      className="bg-surface overflow-x-hidden px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          tone="primary"
          headingId={HEADING_ID}
          title={t('title')}
          subtitle={t('coach')}
          action={<SeeAllLink href="/localities" label={t('seeAll')} />}
        />

        <HomeCarouselRail
          kind="near_you"
          locale={locale}
          listLabelledBy={HEADING_ID}
          prevLabel={tCarousel('prev')}
          nextLabel={tCarousel('next')}
        >
          {items.map((item, i) =>
            item.kind === 'problem' ? (
              <HomeCarouselCard
                key={item.card.id}
                kind="problem"
                card={item.card}
                index={i}
                locale={locale}
                ctaLabel={tProblems('cardCta')}
                labels={labels}
              />
            ) : item.kind === 'event' ? (
              <HomeCarouselCard
                key={item.card.id}
                kind="event"
                card={item.card}
                index={i}
                locale={locale}
                ctaLabel=""
                labels={labels}
              />
            ) : (
              <HomeCarouselCard
                key={item.card.id}
                kind="story"
                card={item.card}
                index={i}
                locale={locale}
                ctaLabel=""
                labels={labels}
              />
            ),
          )}
        </HomeCarouselRail>
      </div>
    </section>
  );
}
