import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import { ArrowLeft } from 'lucide-react';
import { renderMarkdown } from '@/lib/markdown';
import { PERSONA_KEYS } from '@sevapremi/validators';

type Params = { locale: string; slug: string };

// Help articles are persona-organised — every persona reads them.
export const personas = PERSONA_KEYS;

export const revalidate = 3600;

export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('help_articles')
    .select('slug')
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString());
  return [...new Set((data ?? []).map((row) => row.slug as string))].map((slug) => ({ slug }));
}

async function fetchArticle(slug: string, locale: string) {
  const supabase = createPublicClient();
  const base = supabase
    .from('help_articles')
    .select(
      'slug, locale, title, summary_md, body_md, persona_tags, related_slugs, video_url, published_at',
    )
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString());

  const { data } = await base.eq('slug', slug).eq('locale', locale).single();
  if (data) return data;

  if (locale !== 'en') {
    const { data: enData } = await base.eq('slug', slug).eq('locale', 'en').single();
    return enData ?? null;
  }

  return null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = await fetchArticle(slug, locale);
  if (!article) return { title: 'Help' };

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return {
    title: article.title,
    description: article.summary_md.slice(0, 160),
    alternates: {
      canonical: `${base}/${locale}/help/${slug}`,
      languages: {
        en: `${base}/en/help/${slug}`,
        hi: `${base}/hi/help/${slug}`,
      },
    },
    openGraph: {
      title: `${article.title} · SevaPremi Help`,
      description: article.summary_md.slice(0, 160),
      type: 'article',
    },
  };
}

export default async function HelpArticlePage({ params }: { params: Promise<Params> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'help' });

  const article = await fetchArticle(slug, locale);
  if (!article) notFound();

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.summary_md,
    url: `${base}/${locale}/help/${slug}`,
    publisher: { '@type': 'Organization', name: 'SevaPremi', url: base },
  };

  // Fetch related article titles
  let relatedArticles: Array<{ slug: string; title: string }> = [];
  if (article.related_slugs && article.related_slugs.length > 0) {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('help_articles')
      .select('slug, title')
      .in('slug', article.related_slugs)
      .eq('locale', locale)
      .not('published_at', 'is', null);
    relatedArticles = data ?? [];
  }

  const personaTagLabel = (tag: string) => {
    try {
      return t(`personas.tagLabels.${tag}`);
    } catch {
      return tag;
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href="/help"
          className="mb-8 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('backToHelp')}
        </Link>

        <article>
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">{article.title}</h1>
            <p className="mt-2 text-base text-gray-500">{article.summary_md}</p>

            {article.persona_tags && article.persona_tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {article.persona_tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                  >
                    {personaTagLabel(tag)}
                  </span>
                ))}
              </div>
            )}
          </header>

          <div className="border-t border-gray-100 pt-6">{renderMarkdown(article.body_md)}</div>
        </article>

        {relatedArticles.length > 0 && (
          <section className="mt-12 border-t border-gray-100 pt-8">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">
              {t('relatedTerms')}
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/help/${rel.slug}`}
                  className="rounded-full border border-gray-200 px-3 py-1 text-sm text-gray-700 transition-colors hover:border-blue-300 hover:text-blue-700"
                >
                  {rel.title}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
