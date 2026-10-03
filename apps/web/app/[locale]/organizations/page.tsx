import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/coming-soon';

// Thin placeholder until real content ships — keep it out of the index so these
// near-duplicate stub pages don't compete in search.
export const metadata: Metadata = { robots: { index: false, follow: true } };
export default async function OrgsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <ComingSoon
      titleKey="organizations.title"
      bodyKey="organizations.comingSoon"
      waitlistTopic="organizations"
    />
  );
}
