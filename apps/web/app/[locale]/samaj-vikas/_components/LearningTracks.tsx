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
import { LEARNING_TRACKS } from '@/lib/samaj-vikas/learning-tracks';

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

/** The learning-tracks layer of /samaj-vikas: 10 areas, each a stack of topic chips. */
export function LearningTracks() {
  return (
    <section
      id="learning-tracks"
      aria-labelledby="learning-tracks-heading"
      className="mx-auto mt-16 max-w-6xl scroll-mt-28 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-3xl">
        <h2
          id="learning-tracks-heading"
          className="text-3xl font-bold tracking-tight text-emerald-900 sm:text-4xl"
        >
          Learning tracks: 200 topics across 10 areas
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-gray-700">
          Programmes are structured courses. Tracks are the wider library of topics people will be
          able to learn, teach or start a circle around.
        </p>
      </div>

      <nav aria-label="Learning track areas" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {LEARNING_TRACKS.map((category) => (
            <li key={category.slug}>
              <a
                href={`#${category.slug}`}
                className="inline-flex min-h-[44px] items-center rounded-full border border-emerald-200 bg-white px-4 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
              >
                {category.label_en}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 grid grid-cols-1 gap-6">
        {LEARNING_TRACKS.map((category) => {
          const Icon = CATEGORY_ICON[category.slug] ?? BookOpen;
          return (
            <section
              key={category.slug}
              id={category.slug}
              aria-labelledby={`${category.slug}-heading`}
              className="scroll-mt-28 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
            >
              <div className="flex items-start gap-4">
                <span
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"
                  aria-hidden="true"
                >
                  <Icon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <h3
                    id={`${category.slug}-heading`}
                    className="text-2xl font-semibold tracking-tight text-gray-900"
                  >
                    {category.label_en}
                  </h3>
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
              <p className="mt-4 text-xs text-gray-500">{category.topics.length} topics planned</p>
            </section>
          );
        })}
      </div>
    </section>
  );
}
