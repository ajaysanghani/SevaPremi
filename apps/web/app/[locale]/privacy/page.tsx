import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { alternatesFor, canonicalUrl } from '@/lib/seo/canonical';
import { DEFAULT_OG_IMAGE } from '@/lib/seo/page';

// Public legal page — relevant to every persona.
export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return {
    title: t('title'),
    description: t('summary'),
    alternates: alternatesFor(locale, '/privacy'),
    // Skeleton page — content is placeholder until editorial fills the
    // real legal text. Don't index until then.
    robots: { index: false, follow: true },
    openGraph: {
      title: t('title'),
      description: t('summary'),
      url: canonicalUrl(locale, '/privacy'),
      type: 'article',
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'privacy' });

  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="mb-2 text-xs font-medium uppercase tracking-widest text-[rgb(var(--muted-foreground))]">
        {t('eyebrow')}
      </p>
      <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">{t('title')}</h1>
      <p className="mb-8 text-sm text-[rgb(var(--muted-foreground))]">
        {t('lastUpdated', { date: new Date().toISOString().slice(0, 10) })}
      </p>

      <div className="prose prose-sm max-w-none space-y-4 text-[rgb(var(--foreground))]">
        <p>{t('placeholder.intro')}</p>
        <h2 className="mt-8 text-xl font-semibold">{t('placeholder.section1Title')}</h2>
        <p>{t('placeholder.section1Body')}</p>
        <h2 id="mission-to-movement" className="mt-8 scroll-mt-28 text-xl font-semibold">
          {t('placeholder.missionTitle')}
        </h2>
        <p>{t('placeholder.missionBody')}</p>
        <h2 className="mt-8 text-xl font-semibold">{t('placeholder.section2Title')}</h2>
        <p>{t('placeholder.section2Body')}</p>
        <h2 className="mt-8 text-xl font-semibold">{t('placeholder.section3Title')}</h2>
        <p>{t('placeholder.section3Body')}</p>
        <p className="mt-12 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t('placeholder.editorialNote')}
        </p>
      </div>
    </article>
  );
}
