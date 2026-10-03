import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { SectionHeader } from '@sevapremi/ui';
import { getCircleFormats } from '@/lib/circle-formats/get-formats';
import { FormatWall } from '@/components/circle-formats/format-wall';

// Self-development serves people growing a practice (citizen / beneficiary),
// those who convene a group (connector), and cause-driven members (activist).
export const personas = ['citizen', 'beneficiary', 'connector', 'activist'] as const;
export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const canonical = `/${locale}/samaj-vikas/circles`;
  return {
    title: 'Samaj Vikas — self-development practices near you · SevaPremi',
    description:
      'Meditation, yoga, Jeevan Vidya and more — run as local circles across India. Pick a practice and find a group near you.',
    alternates: { canonical, languages: { 'en-IN': '/en/samaj-vikas/circles' } },
    openGraph: {
      title: 'Samaj Vikas — grow yourself, together',
      description: 'Self-development practices running as local circles across India.',
      url: canonical,
      type: 'website',
    },
  };
}

export default async function SamajVikasIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const formats = await getCircleFormats('swavikas');

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Samaj Vikas — self-development practices',
    numberOfItems: formats.length,
    itemListElement: formats.map((f, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: f.name,
      url: `${baseUrl}/${locale}/samaj-vikas/circles/${f.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        <header className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
            Samaj Vikas
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Grow yourself, together
          </h1>
          <p className="text-ink-muted mt-2 text-base">
            Self-development is easier with company. Pick a practice below to see where it runs
            across India — nearest first — and join the next session.
          </p>
        </header>

        <section className="mt-10" aria-labelledby="swavikas-formats-heading">
          <SectionHeader
            headingId="swavikas-formats-heading"
            title="Practices"
            subtitle="Each practice runs as local circles in many places. Tap one to find a group near you."
          />
          <FormatWall formats={formats} basePath="/samaj-vikas/circles" locale={locale} />
        </section>
      </div>
    </>
  );
}
