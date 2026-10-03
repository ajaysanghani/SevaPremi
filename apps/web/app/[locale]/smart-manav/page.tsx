import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { DeckPageView } from '@/components/decks/deck-page-view';
import { DEVANAGARI_FONT } from '@/components/decks/devanagari-font';
import { deckSeo, translatedPageMetadata } from '@/lib/decks/meta';
import { smartManav } from './content';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = smartManav.personas;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return translatedPageMetadata(deckSeo(smartManav), locale);
}

export default async function SmartManavPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DeckPageView deck={smartManav} locale={locale} className={DEVANAGARI_FONT} />;
}
