import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { HelpAnchor } from '@sevapremi/ui';
import { buildOg } from '@/lib/seo/og';
import { SignupForm } from './SignupForm';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Locality Digest',
    locale,
    path: '/locality-digest',
    description: 'A free weekly note on what is actually moving in your locality.',
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: `/${locale}/locality-digest`,
      languages: {
        'en-IN': '/en/locality-digest',
      },
    },
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: 'website',
    },
  };
}

export default async function LocalityDigestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('localityDigest');

  const supabase = await createClient();
  const { data: localities } = await supabase
    .from('localities')
    .select('id, name, type')
    .order('name')
    .limit(100);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: t('title'),
    url: `https://sevapremi.com/${locale}/locality-digest`,
    description: t('metaDescription'),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">
          {t('eyebrow')}
        </p>

        <h1 className="mb-4 text-2xl font-semibold text-gray-900">
          <HelpAnchor slug="locality-digest">{t('title')}</HelpAnchor>
        </h1>

        <p className="mb-10 text-sm leading-relaxed text-gray-600">{t('headline')}</p>

        <SignupForm locale={locale} localities={localities ?? []} />

        <p className="mt-6 text-xs text-gray-400">{t('privacyNote')}</p>
      </div>
    </>
  );
}
