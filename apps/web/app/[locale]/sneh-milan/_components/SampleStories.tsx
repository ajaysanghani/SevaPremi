import { getTranslations } from 'next-intl/server';
import { Sparkles } from 'lucide-react';
import { SAMPLE_STORIES } from '@/lib/stories/sample-stories';

// Illustrative stories of what Sneh Milans tend to grow into — used until
// the real /stories index lands. The shared fixture in
// apps/web/lib/stories/sample-stories.ts powers BOTH this strip and the
// rebuilt /stories index, so editing one place keeps the two surfaces
// in sync.

export async function SampleStories({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'events.samples' });
  return (
    <section
      aria-labelledby="events-samples-heading"
      className="mt-14 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-6 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            {t('eyebrow')}
          </p>
          <h2
            id="events-samples-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl"
          >
            {t('heading')}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-700">{t('intro')}</p>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
        {SAMPLE_STORIES.slice(0, 4).map((story) => (
          <li
            key={story.slug}
            className="flex flex-col rounded-xl border border-emerald-100 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${story.categoryClass}`}
              >
                {story.categoryLabel}
              </span>
              <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-gray-600">
                {t('soon')}
              </span>
            </div>
            <h3 className="mt-2 text-sm font-semibold leading-snug text-gray-900">{story.title}</h3>
            <p className="mt-1 text-xs text-gray-500">{story.locality}</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-700">{story.excerpt}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
