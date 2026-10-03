import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { ComingSoon } from '@/components/coming-soon';
import { alternatesFor } from '@/lib/seo/canonical';

export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  // Thin placeholder until real content ships — keep it out of the index.
  return { alternates: alternatesFor(locale, '/whats-new'), robots: { index: false, follow: true } };
}

export default async function WhatsNewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon titleKey="whatsNew.title" bodyKey="whatsNew.comingSoon" waitlistTopic="whats-new" />;
}
