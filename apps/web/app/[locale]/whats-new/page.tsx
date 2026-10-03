import { setRequestLocale } from 'next-intl/server';
import { ComingSoon } from '@/components/coming-soon';
export default async function WhatsNewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <ComingSoon titleKey="whatsNew.title" bodyKey="whatsNew.comingSoon" waitlistTopic="whats-new" />
  );
}
