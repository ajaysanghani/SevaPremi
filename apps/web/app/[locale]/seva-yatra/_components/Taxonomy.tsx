import {
  Award,
  BookOpen,
  Compass,
  Globe2,
  HandHelping,
  Home,
  Sparkles,
  Tent,
  TreePine,
  type LucideIcon,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SEVA_YATRA_CATEGORIES } from '@/lib/seva-yatra/taxonomy';

// One Lucide icon per editorial category. Keyed by category slug so
// reordering / adding categories in the taxonomy stays declarative — if
// a slug isn't mapped, we fall back to Compass (the SevaYatra brand mark).
const CATEGORY_ICON: Record<string, LucideIcon> = {
  'volunteer-travel': HandHelping,
  'rural-immersion': Tent,
  'fellowship-programs': Award,
  'learning-journeys': BookOpen,
  'impact-tourism': Globe2,
  'community-stays': Home,
  'youth-camps': Sparkles,
  'nature-retreats': TreePine,
};

/**
 * Server-renders the 8-category SevaYatra taxonomy as a stack of
 * category cards. Pure read — no client interactivity, no data fetching.
 * Each yatra is a static chip; in a future PR (P3.x) the chip will
 * deep-link to /yatra/<category>/<topic>.
 */
export async function SevaYatraTaxonomy({
  locale,
  activeKind,
}: {
  locale: string;
  activeKind?: string;
}) {
  const t = await getTranslations({ locale, namespace: 'comingSoon.sevaYatra' });
  const visible = activeKind
    ? SEVA_YATRA_CATEGORIES.filter((c) => c.slug === activeKind)
    : SEVA_YATRA_CATEGORIES;
  return (
    <div className="grid grid-cols-1 gap-6">
      {visible.map((category) => {
        const Icon = CATEGORY_ICON[category.slug] ?? Compass;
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
              {t('yatrasPlanned', { count: category.topics.length })}
            </p>
          </section>
        );
      })}
    </div>
  );
}
