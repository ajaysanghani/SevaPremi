import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { DeckPageView } from '@/components/decks/deck-page-view';
import { GUJARATI_FONT } from '@/components/decks/gujarati-font';
import { deckSeo, translatedPageMetadata } from '@/lib/decks/meta';
import { smartManas } from './content';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = smartManas.personas;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return translatedPageMetadata(deckSeo(smartManas), locale);
}

export default async function SmartManasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DeckPageView deck={smartManas} locale={locale} className={GUJARATI_FONT} />;
}
