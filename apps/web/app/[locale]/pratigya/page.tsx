import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { DEVANAGARI_FONT } from '@/components/decks/devanagari-font';
import { PledgePageView } from '@/components/decks/pledge-page-view';
import { translatedPageMetadata, pledgeSeo } from '@/lib/decks/meta';
import { pratigyaPage } from './content';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = pratigyaPage.personas;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return translatedPageMetadata(pledgeSeo(pratigyaPage), locale);
}

export default async function PratigyaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PledgePageView page={pratigyaPage} locale={locale} className={DEVANAGARI_FONT} />;
}
