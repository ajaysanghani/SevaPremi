import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import { PERSONA_KEYS } from '@sevapremi/validators';

export const personas = PERSONA_KEYS;
export const revalidate = 3600;

// v2 story_details.kind → display outcome (matches the /stories list vocab).
const OUTCOME_FROM_KIND: Record<string, 'success' | 'in_progress' | 'abandoned'> = {
  success: 'success',
  failure: 'abandoned',
  interim: 'in_progress',
};

const OUTCOME_TINTS: Record<string, string> = {
  success: 'bg-emerald-100 text-emerald-800',
  in_progress: 'bg-amber-100 text-amber-800',
  abandoned: 'bg-gray-100 text-gray-700',
};

type StoryDetail = {
  slug: string;
  title: string;
  body: string;
  createdAt: string;
  outcome: 'success' | 'in_progress' | 'abandoned';
  locality: string | null;
  category: string | null;
  authorHandle: string | null;
  metrics: Record<string, unknown>;
};

// story_details has two FKs to content (content_id + problem_content_id), so we
// fetch the detail separately by content_id rather than via an ambiguous embed.
async function getStory(slug: string, locale: string): Promise<StoryDetail | null> {
  const supabase = createPublicClient();
  const { data: row } = (await supabase
    .from('content')
    .select(
      `id, slug, created_at,
       content_i18n ( locale, title, body_md ),
       localities ( name ),
       categories ( label ),
       profiles ( username, full_name )`,
    )
    .eq('type', 'story')
    .eq('slug', slug)
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .single()) as any;

  if (!row) return null;

  const { data: sd } = (await supabase
    .from('story_details')
    .select('kind, metrics')
    .eq('content_id', row.id)
    .maybeSingle()) as any;

  const allI18n: any[] = Array.isArray(row.content_i18n)
    ? row.content_i18n
    : row.content_i18n
      ? [row.content_i18n]
      : [];
  const i18n = allI18n.find((x) => x.locale === locale) ??
    allI18n.find((x) => x.locale === 'en') ??
    allI18n[0] ?? { title: '', body_md: '' };

  const loc = Array.isArray(row.localities) ? row.localities[0] : row.localities;
  const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  const rawMetrics = (sd?.metrics as Record<string, unknown> | null) ?? {};
  const metrics = Object.keys(rawMetrics).length > 0 ? rawMetrics : {};

  return {
    slug: row.slug as string,
    title: (i18n.title as string) ?? '',
    body: (i18n.body_md as string) ?? '',
    createdAt: row.created_at as string,
    outcome: OUTCOME_FROM_KIND[(sd?.kind as string) ?? 'interim'] ?? 'in_progress',
    locality: (loc?.name as string | null) ?? null,
    category: (cat?.label as string | null) ?? null,
    authorHandle:
      (profile?.username as string | null) ?? (profile?.full_name as string | null) ?? null,
    metrics,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const story = await getStory(slug, locale);
  if (!story) return { title: 'Story · SevaPremi' };
  const canonical = `/${locale}/stories/${slug}`;
  const description = story.body.replace(/\n+/g, ' ').slice(0, 160);
  return {
    title: story.title,
    description,
    alternates: { canonical, languages: { 'en-IN': `/en/stories/${slug}` } },
    openGraph: {
      title: story.title,
      description,
      url: canonical,
      type: 'article',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: story.title }],
    },
  };
}

export default async function StoryDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('stories');

  const story = await getStory(slug, locale);
  if (!story) notFound();

  const dateStr = new Date(story.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const paragraphs = story.body.split(/\n{2,}/).filter(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: story.title,
    description: story.body.slice(0, 200),
    datePublished: story.createdAt,
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/${locale}/stories/${slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-3xl px-6 py-10 pb-24">
        <Link
          href="/stories"
          className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
        >
          ← {t('title')}
        </Link>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${OUTCOME_TINTS[story.outcome]}`}
          >
            {t(`outcome.${story.outcome}` as never)}
          </span>
          {story.category && (
            <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              {story.category}
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
          {story.title}
        </h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          {dateStr}
          {story.locality && (
            <span className="before:mx-2 before:content-['·']">{story.locality}</span>
          )}
          {story.authorHandle && (
            <span className="before:mx-2 before:content-['·']">by {story.authorHandle}</span>
          )}
        </p>

        <div className="mt-6 space-y-4 text-base leading-relaxed text-[rgb(var(--foreground))]">
          {paragraphs.map((para, i) => {
            // Render inline markdown: **bold** and - bullet lists
            if (para.trimStart().startsWith('- ')) {
              const items = para.split(/\n/).filter((l) => l.trimStart().startsWith('- '));
              return (
                <ul key={i} className="list-disc space-y-1 pl-5">
                  {items.map((item, j) => (
                    <li key={j}>{item.replace(/^[\s-]+/, '')}</li>
                  ))}
                </ul>
              );
            }
            const parts = para.split(/\*\*(.*?)\*\*/g);
            return (
              <p key={i}>
                {parts.map((part, j) => (j % 2 === 1 ? <strong key={j}>{part}</strong> : part))}
              </p>
            );
          })}
        </div>

        {/* Impact metrics */}
        {Object.keys(story.metrics).length > 0 && (
          <section
            aria-labelledby="metrics-heading"
            className="mt-8 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
          >
            <h2
              id="metrics-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]"
            >
              Impact measured
            </h2>
            <dl className="mt-3 space-y-2">
              {Object.entries(story.metrics).map(([key, val]) => (
                <div key={key} className="flex items-baseline justify-between gap-4">
                  <dt className="text-sm capitalize text-[rgb(var(--muted-foreground))]">
                    {key.replace(/_/g, ' ')}
                  </dt>
                  <dd className="text-sm font-semibold tabular-nums text-[rgb(var(--foreground))]">
                    {String(val)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="mt-10 flex flex-col gap-4 border-t border-[rgb(var(--border))] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/stories"
            className="rounded-full border border-[rgb(var(--border))] px-5 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))]"
          >
            ← {t('title')}
          </Link>
          <Link
            href="/stories/new"
            className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            Share your story
          </Link>
        </div>
      </div>
    </>
  );
}
