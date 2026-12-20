import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { CONTACT_EMAIL, WHATSAPP_CONTACT_DISPLAY } from '@/lib/constants';
import { SITE_URL, alternatesFor } from '@/lib/seo/canonical';
import { FeaturedSolution } from './_components/FeaturedSolution';
import { MissionHighlight } from './_components/MissionHighlight';
import { WhatsappBlock } from './_components/WhatsappBlock';
import { HomeViewedTracker } from './_components/HomeViewedTracker';
import { jsonLdHtml } from '@/components/json-ld';

// The home page serves every persona — it routes each visitor to one of the
// live programmes.
export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternatesFor(locale, '/') };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Organization + WebSite in one @graph: the canonical brand node that search
  // engines and AI answer engines resolve, publisher-linked from the site node.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'SevaPremi',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/brand/sevapremi-logo.png`,
          width: 1052,
          height: 316,
        },
        description:
          'SevaPremi unites citizens, change leaders, experts, NGOs, government and businesses to solve local problems across India.',
        email: CONTACT_EMAIL,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: CONTACT_EMAIL,
          telephone: WHATSAPP_CONTACT_DISPLAY,
        },
        areaServed: { '@type': 'Country', name: 'India' },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'SevaPremi',
        url: SITE_URL,
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />

      <HomeViewedTracker locale={locale} />

      <section className="bg-surface-sunken" aria-labelledby="home-heading">
        <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 sm:py-12 lg:px-8">
          <div
            className="bg-sevapremi-saffronRule mx-auto h-1 w-16 rounded-full"
            aria-hidden="true"
          />
          <h1
            id="home-heading"
            className="font-display text-display sm:text-display-lg text-ink mt-5 text-balance font-bold tracking-tight"
          >
            Meet, learn &amp; solve local problems across India
          </h1>
          <p className="text-body text-ink mx-auto mt-4 max-w-2xl leading-relaxed">
            Stop scrolling, start solving.
          </p>
        </div>
      </section>

      <MissionHighlight locale={locale} />

      <FeaturedSolution locale={locale} />

      <WhatsappBlock locale={locale} />
    </>
  );
}
