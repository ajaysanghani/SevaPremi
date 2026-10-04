import { getTranslations } from 'next-intl/server';
import {
  Activity,
  Baby,
  BookOpen,
  HeartHandshake,
  Leaf,
  Sprout,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { SWAVIKAS_CATEGORIES } from '@/lib/samaj-vikas/programs';
import { LEARNING_TRACKS } from '@/lib/samaj-vikas/learning-tracks';

// One Lucide icon per editorial category. Keyed by category slug so
// reordering / adding categories in the catalog stays declarative — if
// a slug isn't mapped, we fall back to BookOpen.
const CATEGORY_ICON: Record<string, LucideIcon> = {
  'healthy-food-and-nutrition': Sprout,
  'kids-education': BookOpen,
  'parenting-education': Baby,
  mentalwellbeing: Activity,
  'mental-wellbeing': Activity,
  'sustainable-living-and-environment': Leaf,
  'civic-leadership-and-volunteering': Users,
  'money-and-livelihoods': Wallet,
};

// Programme categories that overlap a learning track link to its anchor.
const RELATED_TRACK: Record<string, string> = {
  'mental-wellbeing': 'health-and-wellbeing',
  'sustainable-living-and-environment': 'sustainable-living-and-infrastructure',
};

/**
 * Server-renders the Samaj Vikas catalog as a tall stack of category
 * sections. Each section shows the category headline + blurb, then a
 * grid of 3–4 program cards. Pure read — no client interactivity, no
 * data fetching.
 */
export async function SamajVikasCatalog({
  locale,
  activeKind,
}: {
  locale: string;
  activeKind?: string;
}) {
  const t = await getTranslations({ locale, namespace: 'comingSoon.swaVikas' });
  const visible = activeKind
    ? SWAVIKAS_CATEGORIES.filter((c) => c.slug === activeKind)
    : SWAVIKAS_CATEGORIES;
  return (
    <div className="grid grid-cols-1 gap-6">
      {visible.map((category) => {
        const Icon = CATEGORY_ICON[category.slug] ?? BookOpen;
        const track = LEARNING_TRACKS.find((c) => c.slug === RELATED_TRACK[category.slug]);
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

            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {category.programs.map((program) => (
                <li
                  key={program.slug}
                  className={`flex flex-col rounded-xl border border-gray-100 p-4 ${category.tint}/40`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${category.tint}`}
                    >
                      {category.label_en}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold leading-snug text-gray-900">
                    {program.label_en}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                    <HeartHandshake size={12} aria-hidden="true" />
                    {t('byPartner', { partner: program.partner_en })}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {program.modules.map((mod) => (
                      <li key={mod}>
                        <span className="inline-flex items-center rounded-full border border-emerald-100 bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-900">
                          {mod}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-gray-500">
              {t('programsPlanned', { count: category.programs.length })}
            </p>
            {track ? (
              <p className="mt-2 text-sm">
                <a
                  href={`#${track.slug}`}
                  className="font-medium text-emerald-800 underline underline-offset-4"
                >
                  See the {track.label_en} learning track
                </a>
              </p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
