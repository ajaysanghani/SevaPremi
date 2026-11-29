import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { IntroductionPage, introductionMetadata } from '@sasarjan/web-core';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { JsonLd } from '@/components/json-ld';
import { getEcosystemSite } from '@/lib/ecosystem-site';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';

export const personas = PERSONA_KEYS;

const PATH = '/ecosystem';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale,
    path: PATH,
    title: introductionMetadata.title,
    description: introductionMetadata.description,
  });
}

export default async function EcosystemPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const site = await getEcosystemSite(locale);

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: introductionMetadata.title,
          description: introductionMetadata.description,
          url: canonicalUrl(locale, PATH),
          inLanguage: 'en-IN',
          publisher: { '@id': `${SITE_URL}/#organization` },
        }}
      />
      <IntroductionPage site={site} linkComponent={Link} />
    </>
  );
}
