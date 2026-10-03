import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CarouselStatLabels } from './HomeCarouselCard';

/** One labels object shared by every home card (fact-line vocabulary). */
export async function getCarouselStatLabels(locale: string): Promise<CarouselStatLabels> {
  const tCarousel = await getTranslations({ locale, namespace: 'homeV3.carousel' });
  const tSeverity = await getTranslations({ locale, namespace: 'problems.severity' });
  return {
    likes: tCarousel('likes'),
    verified: tCarousel('verified'),
    going: tCarousel('going'),
    readStory: tCarousel('readStory'),
    severity: [
      '',
      tSeverity('minor'),
      tSeverity('low'),
      tSeverity('moderate'),
      tSeverity('high'),
      tSeverity('critical'),
    ],
  };
}

/** Quiet "See all (N)" text link — lives in the section-header row (§6.2). */
export function SeeAllLink({
  href,
  label,
  count,
}: {
  href: string;
  label: string;
  count?: number;
}) {
  return (
    <Link
      href={href as never}
      className="text-meta text-brand-700 hover:text-brand-800 inline-flex min-h-[44px] items-center gap-1 font-semibold underline-offset-4 hover:underline"
    >
      {label}
      {count && count > 0 ? ` (${count})` : ''}
      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </Link>
  );
}
