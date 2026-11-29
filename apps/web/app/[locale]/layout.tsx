import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Fraunces, Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { SharedFooter } from '@sasarjan/web-core';
import { notFound } from 'next/navigation';
import { isRtl, hasTranslations } from '@sevapremi/i18n';
import { Link, routing, type Locale } from '@/i18n/routing';
import { AppShell } from '@/components/app-shell';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';
import { getEcosystemSite } from '@/lib/ecosystem-site';
import { PostHogProvider } from '@sevapremi/analytics';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

// Fraunces — display serif for the homepage hook ("Meet. Bond. Grow. Solve.").
// Body copy uses Inter via --font-inter; this only exposes --font-fraunces.
const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-fraunces',
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const translated = hasTranslations(locale as Locale);
  const title = 'SevaPremi — Meet, Learn & Solve Local Problems Across India';
  const description =
    'SevaPremi helps individuals and organizations across India to meet locally and online, learn together, volunteer and solve real community challenges by uniting the strengths of citizens, business owners, corporates, NGOs, Government, experts, academic institutes, youth and change leaders, NRIs, Donors, Researchers and others with time, money, expertise and resources.';

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: '%s · SevaPremi',
    },
    description,
    openGraph: {
      siteName: 'SevaPremi',
      type: 'website',
      title,
      description,
      url: canonicalUrl(locale, '/'),
      locale,
      // Site-wide default card — resolves against metadataBase to the branded
      // root /opengraph-image. Routes that set their own openGraph.images override it.
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image'],
    },
    robots: translated ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();
  const ecosystemSite = await getEcosystemSite(locale);

  return (
    <html
      lang={locale}
      dir={isRtl(locale as Locale) ? 'rtl' : 'ltr'}
      className={`${inter.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-[rgb(var(--background))] text-[rgb(var(--foreground))] antialiased">
        <PostHogProvider>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <AppShell
              ecosystemBand={
                <SharedFooter variant="band" site={ecosystemSite} linkComponent={Link} />
              }
              ecosystemBandCondensed={
                <SharedFooter variant="band" site={ecosystemSite} linkComponent={Link} condensed />
              }
            >
              {children}
            </AppShell>
          </NextIntlClientProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
