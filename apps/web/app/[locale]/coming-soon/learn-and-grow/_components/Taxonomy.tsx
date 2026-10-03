import {
  Activity,
  BookOpen,
  Brush,
  Cpu,
  Globe2,
  GraduationCap,
  Leaf,
  Recycle,
  Sprout,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { LEARN_AND_GROW_CATEGORIES } from '@/lib/learn-and-grow/taxonomy';

// One Lucide icon per editorial category. Keyed by category slug so
// reordering / adding categories in the taxonomy stays declarative — if a
// slug isn't mapped, we fall back to BookOpen rather than throwing.
const CATEGORY_ICON: Record<string, LucideIcon> = {
  'health-and-wellbeing': Activity,
  'sustainability-and-circular-economy': Recycle,
  'nature-and-environment': Leaf,
  'sustainable-living-and-infrastructure': Wrench,
  'farming-and-rural-development': Sprout,
  'education-and-human-potential': GraduationCap,
  'community-and-society': Users,
  'livelihoods-and-ethical-entrepreneurship': Globe2,
  'technology-for-good': Cpu,
  'arts-culture-and-conscious-media': Brush,
};

/**
 * Server-renders the 10-category taxonomy as a tall stack of category
 * cards. Pure read — no client interactivity, no data fetching. Each
 * topic is a static chip; in a future PR (P3.x) the chip will deep-link
 * to /learn/<category>/<topic>.
 */
export async function LearnAndGrowTaxonomy({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'comingSoon.learnAndGrow' });
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:px-8">
      {LEARN_AND_GROW_CATEGORIES.map((category) => {
        const Icon = CATEGORY_ICON[category.slug] ?? BookOpen;
        return (
          <section
            key={category.slug}
            id={category.slug}
            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-start gap-4">
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"
                aria-hidden="true"
              >
                <Icon className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
                  {category.label_en}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:text-base">
                  {category.blurb_en}
                </p>
              </div>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2">
              {category.topics.map((topic) => (
                <li key={topic.slug}>
                  <span className="inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50/60 px-3 py-1 text-xs font-medium text-emerald-900 sm:text-sm">
                    {topic.label_en}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-gray-500">
              {t('tracksPlanned', { count: category.topics.length })}
            </p>
          </section>
        );
      })}
    </div>
  );
}
