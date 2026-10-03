import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { buildGlossaryEntries, slugifyTerm, type HelpArticleSummary } from '../help-content';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'help' });
  return {
    title: t('glossaryPage.metaTitle'),
    description: t('glossaryPage.metaDescription'),
  };
}

type Article = HelpArticleSummary;

export default async function GlossaryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'help' });

  const supabase = await createClient();
  const { data } = await supabase
    .from('help_articles')
    .select('slug, title, summary_md')
    .eq('locale', locale)
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString())
    .order('title');

  const entries = buildGlossaryEntries((data ?? []) as Article[], (key) => t(key));
  const grouped = entries.reduce<Record<string, typeof entries>>((acc, entry) => {
    const letter = entry.label.charAt(0).toUpperCase();
    if (!acc[letter]) acc[letter] = [];
    acc[letter].push(entry);
    return acc;
  }, {});
  const letters = Object.keys(grouped).sort();

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Link
          href="/help"
          className="mb-8 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('backToHelp')}
        </Link>

        <header className="mb-8 max-w-3xl">
          <h1 className="text-4xl font-bold text-gray-950">{t('glossaryPage.title')}</h1>
          <p className="mt-3 text-base leading-7 text-gray-600">{t('glossaryPage.body')}</p>
        </header>

        <div className="mb-8 flex flex-wrap gap-1.5">
          {letters.map((letter) => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-gray-200 bg-white px-2 text-sm font-semibold text-gray-700 hover:border-emerald-300 hover:text-emerald-800"
            >
              {letter}
            </a>
          ))}
        </div>

        <div className="space-y-10">
          {letters.map((letter) => (
            <section key={letter} id={`letter-${letter}`}>
              <h2 className="mb-4 border-b border-gray-200 pb-2 text-2xl font-bold text-gray-950">
                {letter}
              </h2>
              <dl className="grid gap-3 md:grid-cols-2">
                {(grouped[letter] ?? []).map((entry) => {
                  const id = `term-${slugifyTerm(entry.label)}`;
                  return (
                    <div
                      key={entry.label}
                      id={id}
                      className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
                    >
                      <dt className="flex items-start justify-between gap-3">
                        {entry.slug ? (
                          <Link
                            href={`/help/${entry.slug}`}
                            className="text-base font-semibold text-emerald-800 hover:underline"
                          >
                            {entry.label}
                          </Link>
                        ) : (
                          <span className="text-base font-semibold text-gray-950">
                            {entry.label}
                          </span>
                        )}
                        <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                          {entry.stage === 'available'
                            ? t('glossaryPage.stageArticle')
                            : t('glossaryPage.stageComingSoon')}
                        </span>
                      </dt>
                      <dd className="mt-2 text-sm leading-6 text-gray-600">{entry.summary}</dd>
                      {entry.slug && (
                        <Link
                          href={`/help/${entry.slug}`}
                          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-900"
                        >
                          {t('glossaryPage.readArticle')}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}

          {entries.length === 0 && <p className="text-gray-500">{t('glossaryPage.empty')}</p>}
        </div>
      </div>
    </div>
  );
}
