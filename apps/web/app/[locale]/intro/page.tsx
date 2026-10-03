import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { pageMetadata } from '@/lib/seo/page';
import { IntroDeck } from './_components/intro-deck';

// The intro tour is for everyone — every persona benefits from seeing the platform end-to-end.
export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    ...pageMetadata({
      locale,
      path: '/intro',
      title: 'A guided introduction',
      description:
        'An end-to-end walkthrough of SevaPremi for collaborators, stakeholders, and early team — what we are building, why, and how it works on the ground.',
    }),
    // A guided onboarding surface, not a content page: public but out of the index.
    robots: { index: false, follow: true },
  };
}

export default async function IntroPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // No accounts on the lite site, so every visitor gets the full tour.
  return <IntroDeck authed />;
}
