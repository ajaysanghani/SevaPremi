import { getTranslations } from 'next-intl/server';
import { ShieldCheck } from 'lucide-react';
import { Card, Chip, SectionHeader } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { SeeAllLink } from './home-shared';
import type { LocationTierCard } from '@/lib/location-tier-showcase';

const HEADING_ID = 'location-tiers-heading';

/**
 * "Every kind of place" — the P4.1.1 archetype/tier layer made concrete: a
 * fixed, curated spread of real pilot localities from megacity to remote
 * village, each showing its live problem count. Sits right before
 * <ProblemsPulse> so "what kind of place is this" precedes "what's being
 * solved there".
 */
export async function LocationTierShowcase({
  cards,
  locale,
}: {
  cards: LocationTierCard[];
  locale: string;
}) {
  if (cards.length === 0) return null;

  const t = await getTranslations({ locale, namespace: 'homeV3.locationTiers' });

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="bg-surface-sunken px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          tone="indigo"
          headingId={HEADING_ID}
          title={t('title')}
          subtitle={t('subtitle')}
          action={<SeeAllLink href="/localities" label={t('browseAll')} />}
        />

        <ul
          role="list"
          aria-labelledby={HEADING_ID}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
        >
          {cards.map((card) => (
            <li key={card.slug}>
              <Link
                href={`/localities/${card.slug}` as never}
                className="focus-visible:outline-ring group block h-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Card className="flex-col overflow-hidden">
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chip tone="cta">{card.tierLabel}</Chip>
                      <Chip tone="label">{card.archetypeLabel}</Chip>
                    </div>
                    <h3 className="text-subhead text-ink group-hover:text-brand-700 mt-2.5 line-clamp-2 font-semibold">
                      {card.name}
                    </h3>
                    <div className="text-meta text-ink-muted mt-auto flex items-center gap-1.5 pt-3">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {card.problemCount > 0
                        ? `${card.problemCount} ${card.problemCount === 1 ? t('problemTracked') : t('problemsTracked')}`
                        : t('noProblemsYet')}
                    </div>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
