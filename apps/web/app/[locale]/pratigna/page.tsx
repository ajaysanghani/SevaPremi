import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { GUJARATI_FONT } from '@/components/decks/gujarati-font';
import { PledgePageView } from '@/components/decks/pledge-page-view';
import { pledgeSeo, translatedPageMetadata } from '@/lib/decks/meta';
import { pratignaPage } from './content';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = pratignaPage.personas;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return translatedPageMetadata(pledgeSeo(pratignaPage), locale);
}

export default async function PratignaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PledgePageView page={pratignaPage} locale={locale} className={GUJARATI_FONT} />;
}
