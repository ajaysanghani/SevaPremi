import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/coming-soon';
export default async function TrendingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <ComingSoon titleKey="trending.title" bodyKey="trending.comingSoon" waitlistTopic="trending" />
  );
}
