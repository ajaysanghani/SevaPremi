import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { alternatesFor } from '@/lib/seo/canonical';
import { buildOg } from '@/lib/seo/og';
import { DEFAULT_OG_IMAGE } from '@/lib/seo/page';
import { CHARTER } from './_content/charter-content';
import { CharterCta } from './_components/charter-cta';
import { jsonLdHtml } from '@/components/json-ld';

// The Charter speaks to everyone the platform serves.
export const personas = PERSONA_KEYS;

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: CHARTER.title,
    description: CHARTER.subtitle,
    locale,
    path: '/charter',
  });

  return {
    title: CHARTER.title,
    description: CHARTER.subtitle,
    alternates: alternatesFor(locale, '/charter'),
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: 'website',
      siteName: 'SevaPremi',
      locale,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function CharterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const og = buildOg({
    type: 'page',
    title: CHARTER.title,
    description: CHARTER.subtitle,
    locale,
    path: '/charter',
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: CHARTER.title,
    description: CHARTER.subtitle,
    url: og.url,
    inLanguage: locale,
    isPartOf: { '@type': 'WebSite', name: 'SevaPremi', url: BASE_URL },
  };

  const sections = [CHARTER.preamble, ...CHARTER.sections, CHARTER.closing];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />

      <div className="bg-sevapremi-khadi text-sevapremi-indigoDeep min-h-screen">
        <div className="mx-auto max-w-prose px-5 py-12 sm:px-6 sm:py-16 lg:py-20">
          <article>
            <header className="mb-10 sm:mb-12">
              <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                {CHARTER.title}
              </h1>
              <p className="text-sevapremi-indigoDeep/70 mt-3 text-lg italic sm:text-xl">
                {CHARTER.subtitle}
              </p>
              <div className="bg-sevapremi-saffronRule/70 mt-6 h-1 w-16 rounded-full" />
            </header>

            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                className={
                  index > 0
                    ? 'border-sevapremi-indigoDeep/10 mt-10 scroll-mt-28 border-t pt-10 sm:mt-12 sm:pt-12'
                    : 'scroll-mt-28'
                }
              >
                <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                  {section.number != null && (
                    <span className="text-saffron-700">{section.number}. </span>
                  )}
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.blocks.map((block, i) =>
                    block.type === 'quote' ? (
                      <blockquote
                        key={i}
                        className="border-sevapremi-saffronRule/60 space-y-1 border-l-4 pl-5 text-lg italic sm:text-xl"
                      >
                        {block.lines.map((line, j) => (
                          <p key={j}>{line}</p>
                        ))}
                      </blockquote>
                    ) : (
                      <p
                        key={i}
                        className="text-sevapremi-indigoDeep/85 text-base leading-relaxed sm:text-lg"
                      >
                        {block.text}
                      </p>
                    ),
                  )}
                </div>
              </section>
            ))}
          </article>

          {/* Closing call — the Charter's final line lands straight into the CTAs. */}
          <section
            aria-labelledby="charter-callout"
            className="border-sevapremi-indigoDeep/10 mt-12 rounded-2xl border bg-white/60 p-6 text-center sm:mt-14 sm:p-10"
          >
            <p
              id="charter-callout"
              className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl"
            >
              {CHARTER.closing.callout}
            </p>
            <div className="mt-7">
              <CharterCta locale={locale} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
