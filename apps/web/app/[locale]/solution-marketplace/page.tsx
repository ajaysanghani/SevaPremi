import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { FeaturePage, featurePageMetadata } from '@/components/feature-page';
import { content } from '@/lib/feature-pages/solution-marketplace';

export const personas: PersonaKey[] = content.personas.map((p) => p.key);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return featurePageMetadata(content, locale);
}

export default async function SolutionMarketplacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FeaturePage content={content} locale={locale} />;
}
