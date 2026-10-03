import { getTranslations } from 'next-intl/server';
import { EmptyStateCoach } from '@sevapremi/ui';

// Coached zero-state (§8.2) for the unlikely case where no section has
// enough content to render. EmptyStateCoach owns the one CTA.
export async function EmptyHomeFallback({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'homeV3.emptyFallback' });

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <EmptyStateCoach message={t('message')} ctaLabel={t('cta')} ctaHref={`/${locale}/problems`} />
    </div>
  );
}
